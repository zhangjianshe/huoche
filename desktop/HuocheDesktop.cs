using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
using System.Reflection;
using System.Threading;
using System.Drawing;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Net;
using System.Net.Sockets;
using System.Windows.Forms;

internal static class HuocheDesktop {
    static string dataDirectory, updateDirectory, origin;
    static TcpListener server;
    static readonly object updateLock = new object();
    static byte[] embeddedHtml, embeddedVersion, icon;
    static string remoteManifest; static bool offline;
    static DateTime remoteChecked = DateTime.MinValue;
    static readonly string[] RemoteRoots = {"https://huoche.mapway.cn/"};
    static string VersionOf(string json) { var m=Regex.Match(json,"\"version\"\\s*:\\s*\"([0-9]+\\.[0-9]+\\.[0-9]+)\""); if(!m.Success)throw new Exception("Invalid release manifest");return m.Groups[1].Value; }
    static byte[] Resource(string name) { using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) { if(input==null)throw new Exception("Missing game resource");using(var result=new MemoryStream()){input.CopyTo(result);return result.ToArray();} } }
    static bool ValidContent(byte[] html,byte[] manifest) {var json=Encoding.UTF8.GetString(manifest);var match=Regex.Match(json,"\"contentSha256\"\\s*:\\s*\"([a-f0-9]{64})\"");if(!match.Success)return false;var text=Encoding.UTF8.GetString(html).TrimStart('\ufeff').Replace("\r\n","\n");if(!text.Contains("const GAME_RELEASE='"+VersionOf(json)+"'"))return false;using(var hash=SHA256.Create()){var bytes=hash.ComputeHash(Encoding.UTF8.GetBytes(text));var actual=BitConverter.ToString(bytes).Replace("-","").ToLowerInvariant();return actual==match.Groups[1].Value;}}
    static bool TryUpdatedContent(out byte[] html,out byte[] manifest) {html=null;manifest=null;lock(updateLock)try{var file=Path.Combine(updateDirectory,"index.html");var meta=Path.Combine(updateDirectory,"version.json");if(!File.Exists(file)||!File.Exists(meta))return false;var candidate=File.ReadAllBytes(file);var candidateManifest=File.ReadAllBytes(meta);if(new Version(VersionOf(Encoding.UTF8.GetString(candidateManifest)))<new Version(VersionOf(Encoding.UTF8.GetString(embeddedVersion)))||!ValidContent(candidate,candidateManifest))return false;html=candidate;manifest=candidateManifest;return true;}catch{return false;}}
    static byte[] CurrentManifest() {byte[] html,manifest;return TryUpdatedContent(out html,out manifest)?manifest:embeddedVersion;}
    static byte[] CurrentHtml() {byte[] html,manifest;return TryUpdatedContent(out html,out manifest)?html:embeddedHtml;}
    static string Download(string name) {Exception last=null;foreach(var root in RemoteRoots)try{var request=(HttpWebRequest)WebRequest.Create(root+name+"?desktop="+DateTime.UtcNow.Ticks);request.Timeout=20000;request.ReadWriteTimeout=120000;request.UserAgent="HuocheDesktop/2.0";request.CachePolicy=new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);using(var response=request.GetResponse())using(var input=new StreamReader(response.GetResponseStream(),Encoding.UTF8)){return input.ReadToEnd();}}catch(Exception error){last=error;}throw new IOException("Unable to connect to update service",last);}
    static string LatestManifest(bool force=false) { if(offline&&force)throw new IOException("Offline");if(offline)return Encoding.UTF8.GetString(CurrentManifest());lock(updateLock){if(!force&&(DateTime.UtcNow-remoteChecked).TotalSeconds<60&&remoteManifest!=null)return remoteManifest;remoteChecked=DateTime.UtcNow;var local=Encoding.UTF8.GetString(CurrentManifest());try{var remote=Download("version.json");remoteManifest=new Version(VersionOf(remote))>new Version(VersionOf(local))?remote:local;}catch{if(force)throw;remoteManifest=local;}return remoteManifest;} }
    static void ApplyUpdate() { if(offline)throw new Exception("Offline");lock(updateLock){var manifest=Download("version.json");var version=VersionOf(manifest);if(new Version(version)<=new Version(VersionOf(Encoding.UTF8.GetString(CurrentManifest()))))return;var html=Download("index.html");if(!ValidContent(Encoding.UTF8.GetBytes(html),Encoding.UTF8.GetBytes(manifest))||!html.Contains("GENERATED_MUSIC_ONLY"))throw new Exception("Downloaded game does not match release");Directory.CreateDirectory(updateDirectory);File.WriteAllText(Path.Combine(updateDirectory,"index.pending"),html,new UTF8Encoding(false));File.WriteAllText(Path.Combine(updateDirectory,"version.pending"),manifest,new UTF8Encoding(false));Replace(Path.Combine(updateDirectory,"index.pending"),Path.Combine(updateDirectory,"index.html"));Replace(Path.Combine(updateDirectory,"version.pending"),Path.Combine(updateDirectory,"version.json"));remoteManifest=manifest;} }
    static void Replace(string pending,string target) {if(File.Exists(target))File.Replace(pending,target,target+".bak");else File.Move(pending,target);}
    static byte[] DesktopHtml() {var html=Encoding.UTF8.GetString(CurrentHtml());return Encoding.UTF8.GetBytes(html.Replace("<script>","<script>window.HUOCHE_DESKTOP=true;window.HUOCHE_DESKTOP_HOST_VERSION='"+VersionOf(Encoding.UTF8.GetString(embeddedVersion))+"';"));}
    static void Respond(TcpClient client) {using(client)try{client.ReceiveTimeout=5000;client.SendTimeout=5000;using(var stream=client.GetStream())using(var reader=new StreamReader(stream,Encoding.ASCII,false,4096,true)){var first=reader.ReadLine();if(first==null||first.Length>4096)return;var parts=first.Split(' ');if(parts.Length<2)return;string line,requestOrigin=null,appHeader=null;int length=first.Length;while(!string.IsNullOrEmpty(line=reader.ReadLine())){length+=line.Length;if(length>16384)return;var colon=line.IndexOf(':');if(colon<0)continue;var key=line.Substring(0,colon).Trim();var value=line.Substring(colon+1).Trim();if(key.Equals("Origin",StringComparison.OrdinalIgnoreCase))requestOrigin=value;if(key.Equals("X-Huoche-Desktop",StringComparison.OrdinalIgnoreCase))appHeader=value;}
        var path=parts[1].Split('?')[0];byte[] body;string type="text/plain; charset=utf-8",status="200 OK";
        if(path=="/desktop/apply-update"&&parts[0]=="POST"){if(requestOrigin!=origin||appHeader!="1"){status="403 Forbidden";body=Encoding.UTF8.GetBytes("Forbidden");}else try{ApplyUpdate();body=Encoding.UTF8.GetBytes("Updated");}catch{status="503 Service Unavailable";body=Encoding.UTF8.GetBytes("Update unavailable; current game retained");}}
        else if(parts[0]!="GET"){status="405 Method Not Allowed";body=new byte[0];}
        else if(path=="/"||path=="/index.html"){body=DesktopHtml();type="text/html; charset=utf-8";}
        else if(path=="/desktop/check-update"){try{body=Encoding.UTF8.GetBytes(LatestManifest(true));type="application/json";}catch{status="503 Service Unavailable";body=Encoding.UTF8.GetBytes("Update service unavailable");type="text/plain";}}
        else if(path=="/version.json"){body=Encoding.UTF8.GetBytes(LatestManifest());type="application/json";}
        else if(path=="/favicon.ico"){body=icon;type="image/x-icon";}
        else if(path=="/desktop/health"){body=Encoding.UTF8.GetBytes("HuocheDesktop "+VersionOf(Encoding.UTF8.GetString(CurrentManifest())));}
        else{status="404 Not Found";body=new byte[0];}
        var header=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+"\r\nContent-Type: "+type+"\r\nContent-Length: "+body.Length+"\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n");stream.Write(header,0,header.Length);stream.Write(body,0,body.Length);stream.Flush();
    }}catch{} }
    static void Serve() {while(true)try{var client=server.AcceptTcpClient();ThreadPool.QueueUserWorkItem(delegate{Respond(client);});}catch{return;}}

    const string WindowTitle="坎巴拉火车计划 · 本地独立版";
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindow(string className,string windowName);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window,int command);
    static void Log(Exception error) {try{Directory.CreateDirectory(dataDirectory);File.AppendAllText(Path.Combine(dataDirectory,"startup.log"),DateTime.Now.ToString("s")+" "+error+Environment.NewLine);}catch{}}
    sealed class Reply { public byte[] Body;public string Type="text/plain; charset=utf-8";public int Status=200;public string Reason="OK"; }
    static Reply LocalReply(string method,string path,string requestOrigin,string appHeader) {var result=new Reply();
        if(path=="/desktop/apply-update"&&method=="POST"){if(requestOrigin!=origin||appHeader!="1"){result.Status=403;result.Reason="Forbidden";result.Body=new byte[0];}else try{ApplyUpdate();result.Body=Encoding.UTF8.GetBytes("Updated");}catch{result.Status=503;result.Reason="Service Unavailable";result.Body=Encoding.UTF8.GetBytes("Update unavailable; existing version retained");}}
        else if(method!="GET"){result.Status=405;result.Reason="Method Not Allowed";result.Body=new byte[0];}
        else if(path=="/"||path=="/index.html"){result.Body=DesktopHtml();result.Type="text/html; charset=utf-8";}
        else if(path=="/desktop/check-update"){try{result.Body=Encoding.UTF8.GetBytes(LatestManifest(true));result.Type="application/json";}catch{result.Status=503;result.Reason="Service Unavailable";result.Body=Encoding.UTF8.GetBytes("Update service unavailable");}}
        else if(path=="/version.json"){result.Body=Encoding.UTF8.GetBytes(LatestManifest());result.Type="application/json";}
        else if(path=="/favicon.ico"){result.Body=icon;result.Type="image/x-icon";}
        else if(path.StartsWith("/audio/",StringComparison.Ordinal)){var name=Uri.UnescapeDataString(path.Substring(7));var file=Path.Combine(dataDirectory,"audio",name);if(Path.GetFileName(name)==name&&name.EndsWith(".wav",StringComparison.OrdinalIgnoreCase)&&File.Exists(file)){result.Body=File.ReadAllBytes(file);result.Type="audio/wav";}else{result.Status=404;result.Reason="Not Found";result.Body=new byte[0];}}
        else if(path=="/desktop/health"){result.Body=Encoding.UTF8.GetBytes("HuocheDesktop "+VersionOf(Encoding.UTF8.GetString(CurrentManifest())));}
        else{result.Status=404;result.Reason="Not Found";result.Body=new byte[0];}return result;
    }
    delegate bool WindowEnumerator(IntPtr window,IntPtr data);
    [DllImport("user32.dll")] static extern bool EnumWindows(WindowEnumerator callback,IntPtr data);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr window,StringBuilder text,int count);
    static void ActivateGameWindow(){IntPtr target=IntPtr.Zero;EnumWindows(delegate(IntPtr window,IntPtr data){var text=new StringBuilder(256);GetWindowText(window,text,text.Capacity);if(text.ToString().StartsWith(WindowTitle,StringComparison.Ordinal)){target=window;return false;}return true;},IntPtr.Zero);if(target!=IntPtr.Zero){ShowWindow(target,9);SetForegroundWindow(target);}}
    static void RunNativeWindow(int debugPort) {
        bool closing=false;
        var form=new Form {Text=WindowTitle+" v"+VersionOf(Encoding.UTF8.GetString(CurrentManifest())),Size=new Size(1360,900),MinimumSize=new Size(960,640),StartPosition=FormStartPosition.CenterScreen,BackColor=Color.FromArgb(5,8,15),AutoScaleMode=AutoScaleMode.Dpi,WindowState=FormWindowState.Maximized};
        using(var input=new MemoryStream(icon))using(var appIcon=new Icon(input)){form.Icon=(Icon)appIcon.Clone();}
        var status=new Label{Dock=DockStyle.Fill,Text="正在启动游戏…",TextAlign=ContentAlignment.MiddleCenter,ForeColor=Color.White,BackColor=form.BackColor,Font=new Font("Microsoft YaHei",14)};
        var retry=new Button{Text="重新启动游戏",Dock=DockStyle.Bottom,Height=48,Visible=false};
        form.Controls.Add(status);form.Controls.Add(retry);WebView2 view=null;
        Func<Task> initialize=null;
        initialize=async delegate {
            status.Visible=true;status.Text="正在加载游戏引擎…";status.BringToFront();retry.Visible=false;
            try {
                if(view!=null){form.Controls.Remove(view);view.Dispose();}
                view=new WebView2 {Dock=DockStyle.Fill,DefaultBackgroundColor=form.BackColor};form.Controls.Add(view);status.BringToFront();
                var options=new CoreWebView2EnvironmentOptions();if(debugPort>0)options.AdditionalBrowserArguments="--remote-debugging-port="+debugPort+" --remote-debugging-address=127.0.0.1";
                var environment=await CoreWebView2Environment.CreateAsync(null,Path.Combine(dataDirectory,"NativeProfile"),options);
                await view.EnsureCoreWebView2Async(environment);var core=view.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.IsStatusBarEnabled=false;core.Settings.AreDevToolsEnabled=debugPort>0;core.Settings.AreBrowserAcceleratorKeysEnabled=false;core.Settings.IsZoomControlEnabled=false;
                core.NewWindowRequested+=(sender,args)=>{args.Handled=true;};
                core.NavigationStarting+=(sender,args)=>{if(!args.Uri.StartsWith(origin+"/",StringComparison.OrdinalIgnoreCase)&&args.Uri!="about:blank")args.Cancel=true;};
                core.AddWebResourceRequestedFilter(origin+"/*",CoreWebView2WebResourceContext.All);
                core.WebResourceRequested+=async(sender,args)=>{
                    var deferral=args.GetDeferral();try{var uri=new Uri(args.Request.Uri);var method=args.Request.Method;var requestOrigin=args.Request.Headers.Contains("Origin")?args.Request.Headers.GetHeader("Origin"):null;var marker=args.Request.Headers.Contains("X-Huoche-Desktop")?args.Request.Headers.GetHeader("X-Huoche-Desktop"):null;
                        var reply=await Task.Run(()=>LocalReply(method,uri.AbsolutePath,requestOrigin,marker));
                        args.Response=environment.CreateWebResourceResponse(new MemoryStream(reply.Body),reply.Status,reply.Reason,"Content-Type: "+reply.Type+"\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n");
                    }catch(Exception error){Log(error);args.Response=environment.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes("Local game resource failed")),500,"Error","Content-Type: text/plain");}finally{deferral.Complete();}
                };
                core.NavigationCompleted+=(sender,args)=>{if(form.IsDisposed||closing)return;if(args.IsSuccess){status.Visible=false;view.Focus();}else{status.Text="游戏加载失败："+args.WebErrorStatus+"\n点击下方按钮重试。";status.Visible=true;status.BringToFront();retry.Visible=true;retry.BringToFront();}};
                core.ProcessFailed+=(sender,args)=>{if(form.IsDisposed||closing)return;Log(new Exception("WebView2 process failed: "+args.ProcessFailedKind));status.Text="游戏引擎意外退出，请点击下方按钮重试。";status.Visible=true;status.BringToFront();retry.Visible=true;retry.BringToFront();};
                core.WebMessageReceived+=(sender,args)=>{if(!args.Source.StartsWith(origin+"/",StringComparison.Ordinal))return;var message=args.TryGetWebMessageAsString();if(message=="huoche:exit")form.Close();else if(message.StartsWith("huoche:title:",StringComparison.Ordinal))form.Text=message.Substring(13,Math.Min(240,message.Length-13));};
                core.Navigate(origin+"/index.html");
            }catch(Exception error){Log(error);status.Text="游戏启动失败："+error.Message+"\n可点击下方按钮重试。";status.Visible=true;status.BringToFront();retry.Visible=true;retry.BringToFront();}
        };
        form.Shown+=async(sender,args)=>{await initialize();};retry.Click+=async(sender,args)=>{await initialize();};
        form.FormClosing+=async(sender,args)=>{if(closing||view==null||view.CoreWebView2==null)return;args.Cancel=true;closing=true;try{await view.CoreWebView2.ExecuteScriptAsync("if(typeof prepareNativeExit==='function')prepareNativeExit();else if(typeof saveGame==='function')saveGame();");await Task.Delay(700);}catch(Exception error){Log(error);}form.Close();};
        form.FormClosed+=(sender,args)=>{if(view!=null)view.Dispose();};Application.Run(form);
    }
    [STAThread] static void Main(string[] args) {try{
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;bool serveOnly=Array.IndexOf(args,"--serve-only")>=0,uiTest=Array.IndexOf(args,"--ui-test")>=0;offline=(serveOnly||uiTest)&&Array.IndexOf(args,"--offline")>=0;int port=41823,debugPort=0;
        dataDirectory=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"HuocheDesktop");
        if(serveOnly||uiTest)for(int i=0;i<args.Length-1;i++){if(args[i]=="--port")port=int.Parse(args[i+1]);if(args[i]=="--debug-port")debugPort=int.Parse(args[i+1]);if(args[i]=="--data-dir")dataDirectory=Path.GetFullPath(args[i+1]);}
        origin=serveOnly?"http://127.0.0.1:"+port:"https://huoche.local";updateDirectory=Path.Combine(dataDirectory,"updates");Directory.CreateDirectory(dataDirectory);embeddedHtml=Resource("game.index");embeddedVersion=Resource("game.version");icon=Resource("game.icon");if(!ValidContent(embeddedHtml,embeddedVersion))throw new Exception("游戏内容与版本校验不一致，请重新安装。");
        if(serveOnly){server=new TcpListener(IPAddress.Loopback,port);server.Start();var thread=new Thread(Serve);thread.IsBackground=true;thread.Start();Thread.Sleep(Timeout.Infinite);return;}
        using(var mutex=new Mutex(false,"Local\\HuocheDesktop-Native"+(uiTest?"-test":""))){bool owns=false;try{owns=mutex.WaitOne(0);}catch(AbandonedMutexException){owns=true;}if(!owns){ActivateGameWindow();return;}
            try{try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch(EntryPointNotFoundException){}Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);RunNativeWindow(debugPort);}finally{mutex.ReleaseMutex();}}
    }catch(Exception error){Log(error);if(Array.IndexOf(args,"--serve-only")>=0||Array.IndexOf(args,"--ui-test")>=0){Console.Error.WriteLine(error.ToString());Environment.ExitCode=1;return;}MessageBox.Show("游戏启动失败："+error.Message,"坎巴拉火车计划",MessageBoxButtons.OK,MessageBoxIcon.Error);} }
}
