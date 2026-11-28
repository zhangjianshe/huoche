using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Reflection;
using System.Threading;
using System.Diagnostics;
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
    const string RemoteRoot = "https://raw.githubusercontent.com/zhangjianshe/huoche/main/public/";
    static string VersionOf(string json) { var m=Regex.Match(json,"\"version\"\\s*:\\s*\"([0-9]+\\.[0-9]+\\.[0-9]+)\""); if(!m.Success)throw new Exception("Invalid release manifest");return m.Groups[1].Value; }
    static byte[] Resource(string name) { using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) { if(input==null)throw new Exception("Missing game resource");using(var result=new MemoryStream()){input.CopyTo(result);return result.ToArray();} } }
    static byte[] CurrentManifest() {var file=Path.Combine(updateDirectory,"version.json");if(File.Exists(file))try{var saved=File.ReadAllBytes(file);if(new Version(VersionOf(Encoding.UTF8.GetString(saved)))>=new Version(VersionOf(Encoding.UTF8.GetString(embeddedVersion)))&&File.Exists(Path.Combine(updateDirectory,"index.html")))return saved;}catch{}return embeddedVersion;}
    static byte[] CurrentHtml() {var current=VersionOf(Encoding.UTF8.GetString(CurrentManifest()));var file=Path.Combine(updateDirectory,"index.html");if(File.Exists(file)){var html=File.ReadAllText(file);if(html.Contains("const GAME_RELEASE='"+current+"'"))return Encoding.UTF8.GetBytes(html);}return embeddedHtml;}
    static string Download(string name) {var request=(HttpWebRequest)WebRequest.Create(RemoteRoot+name+"?desktop="+DateTime.UtcNow.Ticks);request.Timeout=6000;request.ReadWriteTimeout=6000;request.UserAgent="HuocheDesktop/1.0";using(var response=request.GetResponse())using(var input=new StreamReader(response.GetResponseStream(),Encoding.UTF8)){return input.ReadToEnd();}}
    static string LatestManifest() { if(offline)return Encoding.UTF8.GetString(CurrentManifest());lock(updateLock){if((DateTime.UtcNow-remoteChecked).TotalSeconds<60&&remoteManifest!=null)return remoteManifest;remoteChecked=DateTime.UtcNow;var local=Encoding.UTF8.GetString(CurrentManifest());try{var remote=Download("version.json");remoteManifest=new Version(VersionOf(remote))>new Version(VersionOf(local))?remote:local;}catch{remoteManifest=local;}return remoteManifest;} }
    static void ApplyUpdate() { if(offline)throw new Exception("Offline");lock(updateLock){var manifest=Download("version.json");var version=VersionOf(manifest);if(new Version(version)<=new Version(VersionOf(Encoding.UTF8.GetString(CurrentManifest()))))return;var html=Download("index.html");if(!html.Contains("const GAME_RELEASE='"+version+"'")||!html.Contains("GENERATED_MUSIC_ONLY"))throw new Exception("Downloaded game does not match release");Directory.CreateDirectory(updateDirectory);File.WriteAllText(Path.Combine(updateDirectory,"index.pending"),html,new UTF8Encoding(false));File.WriteAllText(Path.Combine(updateDirectory,"version.pending"),manifest,new UTF8Encoding(false));Replace(Path.Combine(updateDirectory,"index.pending"),Path.Combine(updateDirectory,"index.html"));Replace(Path.Combine(updateDirectory,"version.pending"),Path.Combine(updateDirectory,"version.json"));remoteManifest=manifest;} }
    static void Replace(string pending,string target) {if(File.Exists(target))File.Replace(pending,target,target+".bak");else File.Move(pending,target);}
    static byte[] DesktopHtml() {var html=Encoding.UTF8.GetString(CurrentHtml());return Encoding.UTF8.GetBytes(html.Replace("<script>","<script>window.HUOCHE_DESKTOP=true;"));}
    static void Respond(TcpClient client) {using(client)try{client.ReceiveTimeout=5000;client.SendTimeout=5000;using(var stream=client.GetStream())using(var reader=new StreamReader(stream,Encoding.ASCII,false,4096,true)){var first=reader.ReadLine();if(first==null||first.Length>4096)return;var parts=first.Split(' ');if(parts.Length<2)return;string line,requestOrigin=null,appHeader=null;int length=first.Length;while(!string.IsNullOrEmpty(line=reader.ReadLine())){length+=line.Length;if(length>16384)return;var colon=line.IndexOf(':');if(colon<0)continue;var key=line.Substring(0,colon).Trim();var value=line.Substring(colon+1).Trim();if(key.Equals("Origin",StringComparison.OrdinalIgnoreCase))requestOrigin=value;if(key.Equals("X-Huoche-Desktop",StringComparison.OrdinalIgnoreCase))appHeader=value;}
        var path=parts[1].Split('?')[0];byte[] body;string type="text/plain; charset=utf-8",status="200 OK";
        if(path=="/desktop/apply-update"&&parts[0]=="POST"){if(requestOrigin!=origin||appHeader!="1"){status="403 Forbidden";body=Encoding.UTF8.GetBytes("Forbidden");}else try{ApplyUpdate();body=Encoding.UTF8.GetBytes("Updated");}catch{status="503 Service Unavailable";body=Encoding.UTF8.GetBytes("Update unavailable; current game retained");}}
        else if(parts[0]!="GET"){status="405 Method Not Allowed";body=new byte[0];}
        else if(path=="/"||path=="/index.html"){body=DesktopHtml();type="text/html; charset=utf-8";}
        else if(path=="/version.json"){body=Encoding.UTF8.GetBytes(LatestManifest());type="application/json";}
        else if(path=="/favicon.ico"){body=icon;type="image/x-icon";}
        else if(path=="/desktop/health"){body=Encoding.UTF8.GetBytes("HuocheDesktop "+VersionOf(Encoding.UTF8.GetString(CurrentManifest())));}
        else{status="404 Not Found";body=new byte[0];}
        var header=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+"\r\nContent-Type: "+type+"\r\nContent-Length: "+body.Length+"\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n");stream.Write(header,0,header.Length);stream.Write(body,0,body.Length);stream.Flush();
    }}catch{} }
    static void Serve() {while(true)try{var client=server.AcceptTcpClient();ThreadPool.QueueUserWorkItem(delegate{Respond(client);});}catch{return;}}
    static string FindEngine() {foreach(var root in new[]{Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)})foreach(var suffix in new[]{@"Microsoft\Edge\Application\msedge.exe",@"Google\Chrome\Application\chrome.exe"}){var file=Path.Combine(root,suffix);if(File.Exists(file))return file;}throw new Exception("Microsoft Edge or Google Chrome is required.");}
    [STAThread] static void Main(string[] args) {try{ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;bool serveOnly=Array.IndexOf(args,"--serve-only")>=0;offline=serveOnly&&Array.IndexOf(args,"--offline")>=0;int port=41823;dataDirectory=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"HuocheDesktop");if(serveOnly){for(int i=0;i<args.Length-1;i++){if(args[i]=="--port")port=int.Parse(args[i+1]);if(args[i]=="--data-dir")dataDirectory=Path.GetFullPath(args[i+1]);}}
        origin="http://127.0.0.1:"+port;updateDirectory=Path.Combine(dataDirectory,"updates");Directory.CreateDirectory(dataDirectory);embeddedHtml=Resource("game.index");embeddedVersion=Resource("game.version");icon=Resource("game.icon");
        using(var mutex=new Mutex(false,"Local\\HuocheDesktop-"+port)){if(!serveOnly&&!mutex.WaitOne(0)){Process.Start(new ProcessStartInfo(FindEngine(),"--app="+origin+"/index.html --user-data-dir=\""+Path.Combine(dataDirectory,"Profile")+"\""){UseShellExecute=false,CreateNoWindow=true});return;}
        server=new TcpListener(IPAddress.Loopback,port);server.Start();var thread=new Thread(Serve);thread.IsBackground=true;thread.Start();if(serveOnly){Thread.Sleep(Timeout.Infinite);return;}
        var engine=FindEngine();var start=new ProcessStartInfo(engine,"--app="+origin+"/index.html --user-data-dir=\""+Path.Combine(dataDirectory,"Profile")+"\" --no-first-run --no-default-browser-check --disable-background-mode"){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Normal};using(var app=Process.Start(start)){app.WaitForExit();}server.Stop();mutex.ReleaseMutex();}
    }catch(Exception error){if(Array.IndexOf(args,"--serve-only")>=0){Console.Error.WriteLine(error.ToString());Environment.ExitCode=1;return;}MessageBox.Show("游戏启动失败："+error.Message,"坎巴拉火车计划",MessageBoxButtons.OK,MessageBoxIcon.Error);} }
}
