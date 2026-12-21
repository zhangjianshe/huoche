# 坎巴拉火车计划 · Huoche

A WebGL railway construction and driving game. The game content lives in `public/index.html`; the Windows edition embeds it in a native WinForms/WebView2 window. Creative mode, weather, scenery, sound synthesis and browser-local saves are included.

The route streams new terrain and varied stations as you travel, retires distant geometry, and preserves increasing world distance. Rendering uses a floating origin for long journeys. Large stations have up to sixteen tracks. Request an arrival track from the local simulated dispatcher; the granted route controls the turnout path and entry signal. Optional Chinese speech and ATP braking provide approach and overspeed notices in normal mode; creative mode bypasses enforcement. Speech availability depends on the browser's installed voices. CRH380A, CR400AF, CR400BF and CRH2A-inspired nose profiles can be selected in the workshop settings; these are procedural approximations, not engineering replicas.

## 1.11.6 修正

修正后驾驶端翻转后的门框、踏步和门洞坐标；增加真实网格位置检查，防止门框悬浮到鼻锥附近。包含下述 1.11.5 全部功能。

## 1.11.5 更新

右上角倍速下拉框及选项统一为白底黑字，仅调整该控件。申请连挂改为预设列表，包含车辆方案、存档编组和车库车辆，可选前端或后端。运行中先制动停稳，前后净空满足后保留进路并播放来车鸣笛、黑屏淡变、低速对接、黑屏返回驾驶视角；取消不会追加车辆，完成连接时保留原编组所有车辆的世界位置。不同联挂单元保留各自预设涂装。

站台旅客沿站台走动，按岛式站台相邻股道匹配停车列车；开门后经门口、过道进入座位，下一站可下车。关闭车门会等待正在上下车的旅客完成通行。旅客采用共享姿态模型，关门后不绘制被封闭车体挡住的座位乘客。

没有货车厢的编组会立即锁定货运选择、装载和卸载控件。车门按实际车厢地板高度及曲面重做，先外移再侧滑，并去除穿过门洞的静态蒙皮与涂装。动车组车厢继承头车车型、涂装和蒙皮；高铁目录不再提供双弓/三弓系统，每节车最多一套单弓。

驾驶面板新增时刻表，显示车次、后续站点、计划到发、预计到达以及正点/提前/晚点；时刻表随存档保存。高铁采用 G/D/C，普速采用 K/T/Z 或纯数字车次。显示均为游戏内编排，非真实铁路运行图。

进路允许提前提交并排队，包括咽喉占用时；调度持续复核占用与当前列车几何路径，冲突解除后开放，不在列车下方直接改道。扩大站区与联络线的地形净空，防止丘陵地形遮住轨道。

## 1.11.4 更新

双向前视镜头放在实际车端外，追尾镜头放在整列尾端外，并补偿线路纵坡；隧道沿用前视净空。普速钩舌式与动车密接式车钩分开建模，保留连挂接触面及伸缩杆，修正高速中间车前后车钩高度不一致。

驾驶面板展开后可选集装箱、钢材、煤炭、箱装货物、液体货物并装载。检查停车、车站范围及车厢兼容性；装载增加质量并显示对应外部货物，棚车和罐车货物保持封闭。无合适车厢时拒绝装载并提示加车。

客车门 O 键可重绑定，采用平移开启动画及门洞；停车才能操作，门未关妥禁止牵引。站台增加乘客。ATO 自动控速允许设置目标速度，受线路和车型限速、调度停车点限制；手动牵引、制动、换向会退出 ATO。

站台净空、站房/雨棚高度统一至轨面；道路使用连续高度，汽车轮底与路面使用同一高度基准。增加渐变轮轨噪声、制动及车门排气，降低合成制动尖音。这些是定位到的场景修复，不表示所有无限线路的穿模组合都已穷尽验证。

新增界面词条使用本地词表；清除误生成的巨型拼接翻译键，保留运行时零件名称及截断文本词条，减小网页体积。

## 1.11.3 更新

车库、装配面板和车辆条带的“加入编组”每点一次就追加一辆，不再切换成移出。重复添加生成独立车辆，原来的车辆不删除；只在明确点“移出”或“删除”时减少。复制按整车造价计费，创造模式免费。

中文调度采用更低默认音量、0.94 语速、自然语音优先、短暂停顿和队列播报，不再每次打断重播；增加独立语音音量设置。自然声音是否存在取决于操作系统，缺少自然声音时保留系统可用音色。

车漆和建筑降低镜面感，货车补充制动缸、风缸、制动连杆、手制动轮、软管和紧固件；客车补充风挡折棚与门边把手，修正棚车过高的半圆屋顶。

运行 `npm run benchmark:trs` 生成固定镜头、固定光照的修改前后截图及报告，输出到 `archive/verification/trs-benchmark/`。参考为 N3V/Steam 的 TRS22 官方资料。报告明确区分几何/材质自检和 TRS 整体画质，当前标记 **NOT_CERTIFIED**；没有原作同场景实测，也未成功读取完整参考帧，不虚构对标通过或相似度。

手机触控条、手机菜单与手机专用布局仅在识别为手机设备时启用。桌面浏览器窗口缩窄或使用触摸屏不会触发；Windows 内嵌桌面版始终使用桌面界面。

## 1.11.2 更新

按用户要求恢复 1.9 的槽位拼装，撤销 1.10 的绿点自由拼装、浮空摆放与相关操作。读取含自由拼装车辆的存档时，会先备份到本机 localStorage 的 railwayRetiredFreeAssemblyBackup，再保留常规车辆；没有常规车辆时恢复样板车辆，保留资金与生涯进度。

车库的车辆条带可直接加入或移出编组，编组场可新建五种实际货车；修改后重建运行列车模型。手机增加牵引、制动、鸣笛、地图与视角触控，自动控制像素数量、阴影、远景范围与树木细节。自适应可在设置中关闭以保留手动画质上限；并无 RTX 5090 实机或所有低配手机的帧率保证。同型 AI 车厢共享完整模型数据，减少重复生成与显存复制；全屏地图打开后停止绘制被遮住的三维场景。起步防空转改为短时限制实际牵引，不再永久压低驾驶手柄。

城市横向延伸至更多街区，以近景窗框/阳台/屋顶设备、中景立面和远景体块分级绘制，逐帧分批建立城镇与细节，减少集中创建的停顿。远景体块以轻量着色器补充窗带与楼层纹理，手机常用菜单折叠收起。山区增加离铁路净空外的高山坡面、蜿蜒水道及岸线，移除原来会漫到建筑下方的整片河面，建筑与农田避开水道，街道跨水道处增加短桥，保持原轨面和地形清理逻辑。

每 3600 秒有效游玩时间轮换一个季节，四季循环；暂停和主菜单不推进。树叶色彩与稀疏程度连续变化，秋季有落叶，冬季积雪、春季融雪，天气颜色和降水量缓变。时钟随存档保存。

网页版首次成功缓存后可离线重开，不缓存版本查询和带参数的更新请求。首次启动仍需完整下载，缓存可能被浏览器清理。手机测试采用触屏与低配模拟，并非所有手机实机验证。

## 1.9.0 更新

普速柴油、电力、蒸汽机车采用独立动力约束，清除车体与驾驶室识别中的残留动车属性；不再累计柴油机与牵引电机功率。车型极速限制牵引输出，加速度按用途限制，增强常用制动。普通机车最多安装前后两个驾驶室，配有对应外窗、车门及司机台；柴油机新增随负荷变化的独立音效。

细化车头截面、缩小整流罩开口，增加短鼻 CR400AF-Z 变体，车钩机构仍保留舱内封闭与伸缩检查。动车单臂受电弓采用单根下臂、上框架、绝缘子与碳滑板，接触点与接触线对齐。海岸增加干湿沙滩和颗粒材质过渡。

车间新增干线内燃、调车、货运电力、快速客运机车模板；敞车、棚车、平板车、罐车、漏斗车使用不同模型，可加入玩家编组。预置车辆按完整部件价格收费。

新建存档可选择生涯模式，也可从“生涯”窗口启用。支持列车制造、客运、货运与恒速试验委托，最多同时执行三个，完成后领取经费和科技点；每个新站首次停车获得五点科技。六级科技分支按前置条件研发并解锁安装，任务、货物、科技与领奖记录随存档和更新保留。

机车性能分级参考[中车 HXD3C 产品资料](https://www.crrcgc.cc/crrcgc/2016-01/19/article_41F18B5E06B24F4EAF5DD8FB76107F9E.html)，受电弓结构参考[Schunk 单臂受电弓资料](https://www.schunk-group.com/transit-systems/en/products/pantographs-rail)。游戏模板为近似模型，具体性能还取决于实际安装零件和编组重量。

## 1.8.12 更新

普速 AI 使用独立普通客车和敞车编组，清除从动车模板继承的车头属性。按线路重建站房缓存；普速站采用低站台、砖墙和坡屋顶，高速站保留高站台与现代站房。高架双线分成独立桥面，普通区段中间留空。

右上实时小地图标明当前线路与相邻线路，蓝色代表高速线，橙色代表普速线。按 M 打开大地图，滚轮缩放、左键拖动、双击复位，点击“回到列车”恢复跟随，Esc 关闭。

## 1.8.11 更新

连挂舱改用随车头截面收缩的内衬，移除会露出封闭车壳的旧矩形支架；新增五种车头的完整机构包络检查。修正蓝色饰带重叠和 CR400BF 过大的金色色块。

## 1.8.10 更新

补齐通航主跨桥塔至海床的支撑，并进一步细分海面网格，减轻波浪在大三角面上的折面感。

## 1.8.9 更新

站内和道岔范围内不再重新批准会改变车轮位置的进路；批准延迟期间也再次检查，整列车驶离后才释放路径。运行中禁止打开未连挂车头的整流罩，AI 列车使用独立状态与有效机构坐标，连挂舱增加完整背板、内衬和持续搭接的伸缩杆。

按 M 或点击“线路地图”打开全屏实时地图，显示玩家前后各十公里内的车站和 AI，Esc 关闭；M 可以重新绑定。菜单、地图、音乐、更新重载和桌面退出使用渐变过渡。

按编组选择高铁或普速线路，高铁站间距约九公里、普速约五公里。普速线增加山地曲线、地面信号、曲线限速与海港货运支线。隧道模型和内部镜头共用边界；海岸增加沙滩与渐降海床，港口连接陆地，跨海通航主跨与船只保持净空，机场站附带跑道、塔台和停机坪。新增普通机车牵引的检测列车预设。

CR400BF 调整为白底金色腰带，CRH380A、CRH2A 分别调整轮廓、玻璃与蓝色饰带。模型仍由游戏几何生成。普速信号参考[国家铁路局公布的铁路技术管理规程](https://www.nra.gov.cn/xxgk/gkml/ztjg/gfzd/bmgz/202206/t20220624_327439.shtml)，游戏仅实现红、黄、绿、双黄等简化状态；涂装参考[涂料供应商对 CR400BF 的说明](https://www.akzonobel.com/content/dam/akzonobel-corporate/global/en/regional-assets/china/company-brochure-traditional-chinese-ti-zhong-wen-lr-20200608.pdf)。

## 1.8.8 更新

初始站的站房和站棚独立建模，遮住附近外部镜头时自动淡出，驾驶室和远处视角保留建筑。地面使用细分网格计算实际高度，避免两个巨大三角面跨过低处、把平原轨道和车辆埋住；回归检查直接比较三角面插值后的地面与轨面。

## 1.8.7 更新

双线列车按方向分轨，站内停车避开对向正线，进路占用同时保护两侧咽喉。AI 跟车会考虑前车和玩家的停车；AI 之间也有碰撞判定。AI 追尾玩家不扣玩家资金、声望或报废次数。常规模式的高铁阻力与牵引控制支持 ATP 开启时约 350 km/h 巡航。

四种高铁车头的车钩罩默认关闭，舱内增加背板、吸能装置和连接杆；伸缩杆保持机械搭接。站内连挂增加进路冲突检查和操作提示。地形加入丘陵隧道、河谷桥梁、坡度过渡，缩短海区，隧道内部剔除水面。

桌面更新器改用正式站点，并对连接失败明确报错。旧宿主的 GitHub 下载地址不可达，需要更换修复后的宿主；更新测试保留 1.8.6 游戏内容，验证推迟更新、下载校验、重载和存档恢复。`npm run test:update-live` 必须在正式站点发布之后运行。

## Browser development preview

Install Node.js 22 or newer, then:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:4173. You can also open `public/index.html` directly. Saves belong to the browser and origin: the desktop file, localhost and a deployed website have separate saves.

## Checks

```sh
npm run check
npx playwright install chromium
npm test
npm run test:stream
```

`GAME_URL` can select an already-running HTTP preview for browser tests. `CHROME_PATH` optionally selects an installed Chrome executable.

## Deploy to Cloudflare Workers

This project uses Workers Static Assets, configured by `wrangler.jsonc`.

From your machine:

```sh
npm install
npx wrangler login
npm run deploy:check
npm run deploy
```

Or connect **zhangjianshe/huoche** in Cloudflare's Workers Git integration. Use:

- Production branch: `main`
- Root directory: repository root
- Build command: `npm run check`
- Deploy command: `npx wrangler deploy`

Cloudflare supplies the deployment URL after successful deployment. No Cloudflare credentials are committed here.

## Assets and development history

- `public/`: deployable game and icon.
- `scripts/`: portable preview and validation tools.
- `tests/`: browser smoke test.
- `archive/`: local-only old game versions and historical development scripts. These scripts retain old machine paths and are not the current build pipeline.
- `public/audio/`: optional local KSP recordings, excluded from Git and Workers uploads.

The hosted game uses its generated soundtrack. Local KSP recordings can be used when playing from a file or localhost; they are not licensed as part of this repository. See `THIRD_PARTY_ASSETS.md`.

For future changes, edit `public/index.html`, run the checks, then commit and push. No generated rebuild is needed.

## Driving and dispatch

Driving uses one compact toolbar. Workshop appearance, creative mode and render quality live in the workshop settings; equipment, music and camera actions are folded into the driving equipment menu. Keyboard controls remain available.

Dispatch randomly assigns ordinary or priority service at departure. Route requests check occupancy again before opening; track 2 contains a parked AI service. Signals and ATP react to preceding trains, scheduled maintenance and priority conflicts. This is a local simulation with simplified timed dispatch, not a railway interlocking simulator.

Weather follows the calendar season automatically, with weather intervals and a smooth season transition every active play hour. Station layouts vary by location, including left/right arrangements and 13/16-track hubs with overhead concourses. Terrain, stations and towns stream around unbounded world coordinates.

`npm run test:network` covers model/paint variants, level nose undersides, station variety, signal causes, route occupancy, ATP, seasonal weather and the compact driving UI.

The default EMU consist now uses dedicated 350 km/h intermediate coaches and separately registered 350-rated running gear. Existing default 25G coaches behind the EMU are migrated; other conventional stock keeps its original ratings. Add further EMU coaches from workshop settings. AI traffic uses detailed EMU stock in randomly chosen 3–16-coach formations, excluding the two end power cars.

Train collisions trigger debris, fire, derailment movement and mission failure. Dispatch issues timed local incidents (catenary obstruction, temporary speed restriction or a stopped train), followed by release instructions. These remain simplified game events. Seasonal weather no longer generates dense fog. Station approaches include sleepers, station roads have animated cars, and town buildings are kept outside station track fans.

Run `npm run test:operations` for EMU ratings, consist lengths, individual track occupancy, reverser, weather, incidents and collision checks.

## Version 1.4.0

Traffic consists contain at least three passenger coaches, excluding the power cars. Vehicle detail includes doors, window frames, gangways and underfloor equipment; road cars have wheels, glazing, lamps and trim. Collisions stop both vehicles at contact and animate damped derailment motion, debris and sparks. This is a game collision response rather than an engineering crash simulation.

The workshop is a rail preparation laboratory. Departure runs through black loading/progress, a shunting locomotive towing the built consist, a black transition and arrival at the starting station with brakes applied. Highways stream continuously between towns with station access roads.

Hosted builds poll `version.json` once per minute and expose a **Check update** button. Declining leaves the loaded version running; accepting saves the vehicle configuration, reloads the new page and restores that save. Direct `file://` play requires reopening the file. Existing tabs running versions before 1.4.0 must first reload to receive the update checker.

Prepare future releases with `npm run release -- 1.4.1`, then run checks and deploy `index.html` and `version.json` together. No AI service or external model account is required. `npm run test:departure` verifies the departure sequence and optional update/save flow.

## Version 1.4.1

The departure shot now uses an isolated straight single track in open mountain scenery. A low trackside camera sweeps past the head and along the consist. Both the closing fade to black and the station reveal use 1.2-second background transitions; the station transfer happens behind the black screen. The workshop is unchanged.

## Version 1.4.2

After loading, the game shows a black title card, “国铁集团列车实验厂”, then fades into the assembly workshop. The mountain departure shot uses sampled terrain with smooth normals, procedural ground shading and vegetation instead of spherical placeholder hills.

The game now supports three-wheelset EMU bogies, with third-wheelset installation and rendering checked. Automatic EMU formations distinguish powered cars from trailers, place pantographs every third position, and include an outward-facing rear driving cab with coupling equipment. Reversing in the driving camera uses that rear cab. These are configurable game vehicles, not prototype CR400 technical specifications.

The equipment menu includes dispatcher requests for a protected temporary stop and release. Further operating messages cover braking confirmation, neutral sections, platform work and train spacing. `npm run test:factory` checks the title/fade, three-wheelset bogies, motor/trailer equipment, pantograph spacing, rear driving end and mountain scene.

## Version 1.4.3

The title card now holds for 4.3 seconds before its 1.8-second fade, adding 2.5 seconds of reading time. Assembly rendering is isolated inside a complete hall with walls, roof, roof beams, lighting, maintenance equipment, three internal tracks and parked stock; the yard is visible through the end openings. Towns and public roads are not rendered through the workshop.

Route scenery streams approximately 6.5 km around the camera with an 8 km far clipping plane. City geometry uses distance-based detail, retaining the same building positions and dimensions across all levels. Metropolitan districts span six 1.6 km chunks; each chunk contains hundreds of buildings, including towers, housing and streets. Suburbs, smaller towns and rural areas have different densities and building heights. Nearby facades include window frames, sills, balconies, entrances and roof equipment. Terrain is kept flat under the settlement footprint to prevent buildings sinking into mountain meshes.

`npm run test:city` checks the extended title hold, workshop isolation, parked stock, city/tower density, district types and bounded long-distance streaming. Distributed-power EMUs now validate electrical supply through the consist bus instead of incorrectly rejecting the rear cab for lacking its own pantograph.

## Version 1.4.4 and Windows desktop edition

The CR400AF nose now has a convex elliptical roof and plan contour, a broad oval tip and a level lower edge. The nose length, windshield location and forward lamp placement were revised; an artificial dark ring was removed, and paint ribbons were lifted slightly to avoid intersection flicker. Reference photographs were consulted at the [Jilin Railway Museum](https://museum.jty.edu.cn/Home/Content/20231) and [Wikimedia Commons CR400AF-2001 collection](https://commons.wikimedia.org/wiki/Category:China_Railway_CR400AF-2001). The mesh remains an authored interpretation, not an exact CAD reproduction. No reference images or commercial meshes are redistributed.

Build the local Windows game with `npm run desktop:build`, or install its desktop shortcut with `npm run desktop:install`. The installer backs up the existing browser shortcut and installs a versioned executable under `%LOCALAPPDATA%\HuocheDesktop`. `dist/HuocheDesktop.exe` embeds the game, release manifest and icon; no Node runtime is needed to play. The installed Edge engine (or Chrome fallback) opens an independent app window. Windows .NET Framework is used by the small native host.

The host binds only `127.0.0.1:41823`, serves embedded resources, and stores its own browser profile under `%LOCALAPPDATA%\HuocheDesktop\Profile`. This profile is separate from existing browser saves. Desktop updates check the fixed public GitHub source, require the game's explicit confirmation, validate the downloaded release marker and keep backup content. Failed/offline checks retain the installed version; older remote versions cannot downgrade it. The update POST requires a matching local Origin and custom header.

`npm run test:desktop` checks the built EXE in offline test mode, embedded resources, rejection of untrusted update requests, game startup and the oval contour. Build the EXE first. `--serve-only`, `--port`, `--data-dir` and `--offline` are test-host options; ordinary players use the desktop icon.

## Current Windows edition: 1.4.6

The native host now uses an embedded WebView2 control and in-memory local resources at a private virtual origin. It does not launch Edge/Chrome windows or bind an HTTP port during normal play. The window owns its renderer lifetime, saves the current vehicle on close, and activates the existing native window on a second launch. A test-only loopback server remains available for resource checks.

Windows per-monitor DPI awareness, a matching executable configuration and native-resolution canvas sizing prevent OS bitmap scaling blur. Keep the generated EXE, three DLLs and EXE.config together. The installer creates a versioned app folder and updates the existing desktop shortcut; old saves are retained.

Local KSP WAV recordings are copied from the existing machine-only audio directory by the installer, not redistributed. Native music uses those recordings and never falls back to the synthetic tune. Missing recordings leave music off, including in the hosted build. Electric traction now has one active motor channel; the legacy engine oscillator is muted for electric stock, while diesel/steam and wheel/wind effects remain separate.

Game content and release manifests are validated together with a canonical SHA-256 hash. Stale, incomplete, older or mismatched cached releases are ignored. Window titles, executable properties, embedded content and manifests expose the loaded version. Run the release script after editing game content, then rebuild the EXE.

CR400BF and CRH380A now have separate sampled nose sections, windscreen layouts, lamp placements and paint details, informed by [CR400BF photographs](https://static.zhoudaosh.com/files/5F0629096F342CD0695ADD10CDB8399B0DA2014F86F023607E97CACF39E756B2/353515f2733e141d692ff7c0dbdf5e3f70822323.html) and [CRH380A photographs](https://xinwen.bjd.com.cn/content/s678f3063e4b08edd28f41653.html). They remain authored approximations, not exact engineering replicas. Coupler covers can be opened from the equipment menu.

`npm run test:native` exercises the actual native window, high-DPI render density, original local music (when supplied on this machine), manifest/content integrity, current traction audio, model variants, save/reopen and shutdown in an isolated test profile. Build first with `npm run desktop:build`.

## Nose reconstruction: 1.4.7

CR400AF, CR400BF and CRH380A now use individually shaped, closed ellipsoidal front caps rather than cut-off nose sections. Windshields follow the curved shell with two inset panes; BF cab side windows and gold cheek panels have separate layered surfaces. The nose shell now contains its own underside, removing the projecting tray below the front. Shell winding and outward normals were corrected. Reference images inform the proportions; these are authored interpretations rather than licensed CAD models.

`npm run test:noses` checks closed front tips, distinct model profiles, finite geometry and outward roof normals, and renders front, side and three-quarter views for each of the three types.

## Nose detail pass: 1.4.8

Revised BF length and section proportions, separated its long dark forehead from the glazed windshield, reshaped the cab side window and gold surround, and tapered the paint stripes before the nose tip. The closed front coupler cover now has a thin joint around its cap instead of an underside patch. Section interpolation reaches the terminal cap with a level tangent. These models remain photo-guided interpretations; exact engineering geometry is not available.

## CR400BF-Z: 1.4.9

Adds a separate CR400BF-Z selection with its own nose sections, silver body, broad dark forehead, inset curved windscreen, single wiper, paired upper/lower light clusters and red/yellow ribbon paint. A workshop trial button applies the model to both driving ends and matching paint to the EMU coaches. Surface details use numerical shell normals instead of a fixed upward displacement. Front and side reference photographs are from the [Xi'an railway depot report](https://www.thepaper.cn/newsDetail_forward_25929708); photographs are not bundled. This is an authored model based on photographs, not verified engineering CAD.

## Railway network: 1.5.0

The double-track route now follows a shared curved centerline in the main shader, shadow pass and camera. Long rails, ballast, wires and highways use short segments; the deformation uses bounded phases across floating-origin changes. Streamed junctions add a dispatch-selectable loop connection, freight loops, sidings and crossover geometry. Request track 3 or above before reaching the junction approach to select the connecting line; otherwise the train keeps the main route. Points lock when approached, late conflicting changes are rejected, and the connecting line is limited to 60 km/h. This remains a compact game interlocking, not a complete railway signalling simulation.

Level crossings are on the slower branch rather than the high-speed running tracks. Boom gates close on approach and open after the train clears; local road vehicles wait for an open gate. Roads cross the main line on a bridge with approach embankments. New building generation reserves clearance around these roads. Junction geometry and its moving parts stream out behind the train. BF-Z glazing and cheek lamp positions were also refined.

`npm run test:railway` checks WebGL startup, curved-origin continuity, dispatch branch selection, connected endpoints, approach/tail gate protection, mainline fallback and bounded streaming.

## Rural scenery and Pacific assembly: 1.5.1

Automatic dispatch incidents now have a 25% chance once per ten-minute interval rather than a guaranteed event every 100 seconds. Periodic maintenance/priority holds are rarer and shorter. Route lock rejections were removed; drivers may revise an already selected route, with a brief visual transition instead of an instantaneous lateral jump. Occupied-track checks remain.

Bridge approaches now start beyond the branch railway envelope; the old solid approach fill could intersect the connecting line. The bridge is raised with a clear span across both main tracks and the branch. City districts now occupy one tile in eight rather than six consecutive tiles, with fewer building rows and columns. Irrigated farmland includes plot boundaries, ditches, crop rows and near-field stalks; building clearance around roads remains reserved.

Pacific assembly now has its own model rather than generic locomotive bogie placement: three coupled driving axles, two leading axles, one trailing axle and a separately positioned tender with its own wheelsets. The old untouched sample is migrated, edited wheel counts remain visible, the rigid-frame assembly accepts three driver axles, and removing the tender module removes the tender geometry and shortens the vehicle. Boiler bands, pipes, cab steps, running boards, axle pins, rods and coal detail were added.

## Main menu, saves and route sectors: 1.6.0

Adds a two-level start menu with Help and native Exit, a noninteractive live train camera background and a one-second black interval between loops. The simulation pauses while menus are open. Ten local slots preserve construction plus driving position, consumables, direction and selected route; Continue chooses the newest slot, New uses a fresh sample project, and the original single save is migrated without deletion. In-game controls provide slot saving, 1x/2x/4x speed, restart of the current session checkpoint and return to the start menu.

Station track counts now follow the nearby settlement classification: cities receive large stations, suburbs/towns smaller facilities, rural districts two or three tracks. Main-line sectors include gradual elevated and underground sections with shared train/rail/camera/shadow heights, viaduct piers, tunnel walls/roofs and terrain openings. Coastal water and mountain sectors interrupt the settlement/farmland pattern. These sectors are generated game scenery rather than a geographically surveyed network.

`npm run test:menu` verifies startup preview, paused simulation, ten slots, new/continue/restart state, settlement station sizes, elevated/underground heights and WebGL rendering.

## Factory arrival and menu presentation: 1.6.2

Workshop entry after New/Continue (and return from driving) shows the factory title for 4.3 seconds followed by a 1.8-second fade; driving saves resume directly. The start-menu background cycles through six camera scenes including fast running, opposing traffic, tunnel, platform arrival and a coupling approach, separated by a one-second black interval. Menu buttons include secondary English labels. Settings persist menu language, render scale, vehicle tessellation, tree density, sky noise detail, canvas brightness and master volume. Menu language is separate from the Chinese in-game narrative.

Station names now use place/direction/type names without numeric suffixes. Selected urban stations have airport terminals and a connecting concourse. The menu test covers settings persistence, model-detail geometry changes, factory arrival and rendering all six background scenes.

## Structural envelope, localization and extreme settings: 1.7.0

Elevated decks and piers now use the full connected track/platform envelope rather than a fixed main-line width. Slabs follow the longitudinal slope and foundations continue through low embankment transitions, covering diverging branches and small-station approaches.

Offline dictionaries cover Simplified/Traditional Chinese, English, German, French, Italian, Spanish, Portuguese, Russian, Japanese, Korean, Arabic and Hindi. Localization updates dynamic interface text, part names/descriptions, tooltips, dialogs, ATP speech language and the native window title without translating internal identifiers or user-created save data. Locale resources were machine translated with selected menu terminology curated; railway terminology and grammar are not comprehensively human reviewed. Resources are bundled, and gameplay makes no translation requests. Update resources/locales.json then run npm run locales:embed and the release command when editing translations.

Graphics now offer Low/High/Ultra/Cinematic/Extreme, with independent shadows and view distance. Extreme enables 3x render scaling (within WebGL dimensions and a 100-million-pixel ceiling), 448x224 nose sections, 600 trees per forest chunk, nine sky noise octaves, an 8192 shadow map and up to 81 shadow samples. Distance controls streamed visibility and far clipping. Actual resolution and shadow allocations respect device limits. FPS uses wall time, independent of pause or simulation speed. These settings have not been benchmarked on an RTX 5090 and do not promise a particular GPU utilization.

npm run test:localization checks foreign-language menus, translated in-game text and part names, Traditional Chinese, graphics controls and branch deck coverage. npm run test:menu covers menu/slots/arrival and camera-scene rendering.

## 1.8.0：地面车站、跨海区段与输入设置

小站站内及两端平直段固定为地面高度，联络线通过平滑纵坡下降入站；撤销通过抬高小站来补救的处理。跨海区段使用连续海面，增加海上桥段、海底隧道和带集装箱、岸吊及货船的港口。车轮中心按轨顶加轮径半径安装，构架、悬挂和轮对共用轴距坐标；高铁前转向架与车体安装点重新对齐。

语言更新在浏览器绘制前完成，避免动态界面先显示源文再显示译文。设置按语言与调度语音、画面与模型、整体亮度、声音、按键分组。键位支持单键和组合键、冲突交换与恢复默认。调度仅选择匹配当前语言的本机语音，没有匹配语音时保留翻译后的文字提示。

语言列表共 50 项，目前 30 项译文完整并可选；其余因翻译服务限流暂时禁用并标注待完成。状态见 resources/locale-status.json。机器译文仍需专业术语校对。

## GitHub Actions 发布到 huoche.mapway.cn

工作流：`.github/workflows/cloudflare-worker.yml`。推送 main、v* 标签、发布 Release 或手动运行都会先检查、运行浏览器测试，生成 `huoche-worker-提交哈希` 构建产物，再从同一产物部署到 Cloudflare Worker `huoche`。PR 只构建，不发布。产物仅包含公开游戏页面、版本清单、图标与响应头；本机音乐和桌面配置不在发布包内。

在仓库 Settings → Secrets and variables → Actions 配置：

- `CLOUDFLARE_API_TOKEN`：使用 Cloudflare 的 Edit Cloudflare Workers API token 模板，并授权 mapway.cn 所在账户和区域。
- `CLOUDFLARE_ACCOUNT_ID`：该 Cloudflare 账户的 Account ID。

`mapway.cn` 需要处于对应 Cloudflare 账户管理之下。`wrangler.jsonc` 使用 [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) 绑定 `huoche.mapway.cn`。GitHub Actions 会在部署后核对线上 version.json 的版本及内容哈希。配置 Secrets 后可在 Actions 重新运行工作流。

本地构建：`npm run build:worker`。输出 `dist/worker`。依赖由 package-lock.json 锁定。`npm run test:update` 检查车轮、地面站、跨海连续性、调度语言、界面刷新和按键绑定。

浏览器回归分为四组并行运行，保留全部检查；每组有独立的 30 分钟限时。只有发布产物校验和所有回归组均成功，才能部署同一提交的产物，避免新增真实天气测试挤占整套顺序检查的总限时。

### 1.11.7

修复重复点击取消关门等待；旅客通过门口后即可关门。动车客室改为单扇塞拉门，门板同步车身条带。补充 AF-C、380B、2H 车型选项并同步车厢涂装。连挂后回到头车跟随视角，扩大整列缩放范围；连续插值优化鼻尖收口。新增车型沿用相近车型基础轮廓，不代表精确复刻。

### 1.11.8

车门按钮立即交替开关，取消旅客关门等待。受电弓新增整列单弓／双弓运行选择：只升指定数量，其余折叠。按游戏规则，双弓升起进入分相区会触发电气爆炸和任务失败；单弓、降弓及普通区间不触发该故障。选择随存档保存。

### 1.11.9

连挂限制为最多两组；解挂列表可选择分离端部一组，鸣笛后低速驶离，前方占用时停车。分离时保留车辆位置，限制驶离车辆重复连挂，并保持存档编组数量。AF-Z 头车与车厢采用曲线红色飘带，普通 AF 保持直线红带；鼻尖改为小圆钝端面。保留 1.11.8 的即时开关门和整列单双弓规则。

### 1.11.10

鼻端实体保留，采用局部小圆角过渡；AF-Z 使用独立横截面保持肩线和斜面轮廓。鼻端封板随整流罩一起开启，避免开罩后残留悬空小端面。保留两组连挂上限、选择解挂驶离和 AF-Z 曲线飘带。

### 1.11.11

取消鼻端平面封板的方块感，改为连续外鼓曲面并随整流罩开合。AF-Z 鼻端截面柔化，保留侧面肩线与中段斜面，避免将整个车头磨成圆球。

### 1.11.12

按已核对的 CR400AF-Z-2252 实拍与中车四方资料单独调整 AF-Z：车体和配套车厢宽度、宽钝鼻端、前窗轮廓、前脸灯组与红黄飘带。参考来源记录于 resources/afz-reference.json；参考照片不加入游戏发布资产。模型按照片比例制作，尚非厂家 CAD 精确复刻。

### 1.11.13

AF-Z 鼻部增加实际几何的上肩内收、下颊凹面和下颌弧面，保持中央鼻梁及连续过渡；前窗随该车型曲面贴合。车钩舱测试增加真实网格凹面深度和前窗贴合间距检查。该版本仍是根据实拍比例制作的自建模型，不代表精确复刻。

### 1.11.14

修复驾驶遇到雨雪后返回装配大厅仍绘制降水的问题；室内清除屏幕降水、抑制雨声和落叶，室内渲染不覆雪、不套用户外湿润效果，保留户外天气和季节状态。整流罩仅替换最前端帽为浅圆顶，去掉独立凸尖，保留原有罩壳、铰链、车钩舱和开合动作。新增真实室内外切换回归与端帽网格检查。

### 自动维护与月度更新

已在本机 Codex 创建北京时间每天 09:00 的维护任务及每月 1 日 10:00 的发布任务。每日在独立维护分支检查现有功能：发现可复现问题先修复，没有问题则进行小范围、可比较的画质或建模改进，记录实际测试结果和未检查项。日常维护不推送 main、不发布正式更新；月度验证通过后统一发布网页与桌面版，并保护存档与旧安装。任务记录放在 archive/maintenance/，Git 提交使用中文。

### 1.11.15

返回装配大厅或编组页时，在界面重建前立即清空降水画布并调度雨声渐静，降低慢速设备上天气效果残留的风险。回归测试分别观测原生音频调度和界面重建耗时，保留真实雨雪绘制、着色器参数与声音增益检查。

### 1.11.16

撤销薄圆盖造成的鼻端断层，主体与两扇整流罩改为共享的一体圆鼻，在原有车头长度内自然收口。AF-Z 上轮廓从挡风玻璃前部连续向下转圆，消除先向内凹再落下的反弯；前部上肩凹槽逐渐退出，底部保留车钩舱净空。保留铰链、伸缩机构、连挂位置及大厅天气隔离。

### 1.12.0：中文车辆库与露天编组站（可玩原型阶段）

新增 75 项车辆模板：和谐电力、东风、韶山、和谐内燃、客车、货车和动车组。清单并不代表 75 种精确独立模型已经完成；现阶段采用车型类别原型模型，许多变型沿用同族基础几何。车型卡片明确显示原型及参数核实状态。数据在 resources/cn-stock-playable.json；只有 verifiedFields 中列出的字段有对应资料支持，其余仍是游戏暂估值。不能将这一阶段宣传为完整中国车型库或实车性能精确复刻。

在车辆库右键拾取，鼠标旁显示 48px 方形预览，再移到中间作业股道左键放置；装饰股道和面板不接受放置。车库左键查看信息，右键可再次拿取一辆副本。Esc 取消拿取。动车组模板一次生成八辆，尚未全面核实所有型号的真实编组配置。车辆模型落轨时有短暂显现动画和原创短促装配音效，遵守音量与静音设置。

原装配厂建筑与零件目录入口由露天编组站、车辆信息和车辆库取代；旁边股道是背景，有吊机与货车动态。原零件数据保留用于旧存档读取，不再作为主要操作流程。天气按室外场景绘制雨雪，隧道内仍抑制降水；测试从封闭厂房天气隔离改为露天编组站天气连续性。

新增回送、调车、客运、货运、吊装五种作业。驾驶中停车后从“作业任务”接取；吊装需站内平板车并保持制动，客运需座位及到站开门。货运实际装载增加质量，完成后领取奖励并卸货；调车要求低速牵出再返回。任务、奖励状态和新车辆随存档保存。

按用户当前要求，新车辆库与作业界面暂时仅提供简体中文，范围记录在 resources/localization-policy.json。原有界面与部件数据的 50 语言覆盖继续检查，新增中文模块不声称已翻译。未调用外部翻译服务。

开发源模块为 resources/cn-stock-runtime.js，修改后运行 npm run stock:embed，再执行版本哈希更新。核心检查：npm run test:cn-stock、npm run test:cn-missions、npm run test:cn-yard、npm run test:yard-weather。现有编组重复添加检查改为实际右键拿取与落轨，移动端输入检查等待启动过场结束再操作。

### 2.00.0：统一车辆编组界面

车辆模板与已有车辆合并到左侧同一列表，支持搜索、分类、模型预览图、右键拾取和中间轨道落位，不再打开单独的车辆库窗口。预览图从现有原型模型生成，仍不代表各型号独立精确复刻。桌面版首次进入默认创造模式；左侧固定显示模式按钮，可主动切换常规模式并记住选择。

露天编组站地面扩展至视距外，股道持续延伸，增加站台与背景停放列车。空编组保留固定的镜头目标和可放置轨道。移除编组界面右侧无文字图标。站台、边线和雨棚按实际股道曲线分段布置；站房与雨棚保持实体，外部镜头受建筑边界约束，透视投影使用画布显示比例。

本轮新增的69条界面短句已纳入全部50种语言，撤销此前中文模块的覆盖豁免。49种外语分别检查统一车辆列表与作业任务页；德语页面检查没有反复改写文字。语言包包含机器翻译与人工补写，术语质量仍可继续校订。

后续修复以2.00.1等小版本递增。线上部署通过后再安装同内容桌面包，旧存档保留。

### 2.00.1：75项车型分别定义外形

新增75份逐车型外形配置和对应网格生成：HXD1/HXD2、SS4、DF11G等双节轮廓；东风及和谐内燃的机罩、司机室、走台、格栅和风扇；韶山及和谐电力的端面、设备和转向架组合；客车窗列、通风器、空调机及裙板；敞车、棚车、平车、集装箱骨架车、罐车、漏斗车、冷藏车、凹底车和守车；各动车头部的宽度、顶部下降曲线、鼻端和风挡布局。

不再只在同一成品模型上换色或整体缩放。新检查对75种完整网格做包围盒归一化后计算几何指纹，要求全部不同，同时检查双节机车转向架、乘客门和连挂机构数据。左侧75张预览图由实际新模型重新生成。旧存档中的车型ID保持不变，重新加载会采用新外形。

本次按用户最新要求完成可识别的大致形状；仍是逐车型近似建模，并非工程图精确复刻。相近变型沿用同族几何构建方法，但各有显式配置及独立生成的网格。来源与适用范围记录在resources/stock-shape-references.json。参数仍以车辆卡片的核实状态为准。
