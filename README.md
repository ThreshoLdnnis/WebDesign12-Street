# WebDesign12-Street夜上海

![夜上海夜景封面，中文霓虹招牌沿街亮起，石台右侧显示夜上海](./assets/cover.png)

**夜上海 · 华灯初上** 是一个老上海题材的全屏交互落地页。红砖石库门从中央开启，露出电车驶过的街道。向下滚动，暖灰色的午后逐渐转为深蓝夜色，百货公司、茶馆和戏院的灯牌陆续显亮。继续滚动，石台抬起，浮现「夜上海」三个字。向上滚动可倒回白昼。

## 浏览方式

- 首次打开时，资源解码后短暂停留约 **0.4 秒**，再播放约 **1.17 秒**的揭幕和分片展开。刷新页面可重看开场。
- 展开后，向下滚动或在手机上向上滑动查看夜景，反向滚动可返回白昼。系统启用「减少动态效果」时会跳过揭幕，滚动仍然可用。

| 石库门揭幕 | 展开后的白昼街景 |
| --- | --- |
| ![红砖石库门从两侧滑开，中缝露出上海街景](./assets/previews/reveal.webp) | ![白天的老上海商业街，中文招牌与电车轨道延伸至街道中央](./assets/previews/day.webp) |

## 设计理念

### 从石库门走进街巷

开场以红砖、灰石门框、深木双门和铁艺栏杆呈现老上海的建筑细节。石库门的中缝给动画提供可见的起点。两边向外滑开时，八片街景从中线附近展开，百货与戏院等近景招牌先出现，再露出沿街店面、电车和行人。轨道把视线引向街道中央，让分片在展开后重新组成一条连贯的街道。

### 用同一机位完成昼夜转换

日夜画面共用同一套透视、网格坐标和切片边界。夜景沿用白天的建筑、轨道和招牌位置，换上深蓝天空、暖色窗灯和湿路反光。滚动前段先改变天光和霓虹亮度，中段拉开画面边缘与中央的升幅差，两侧抬升更多，形成视角下倾的观感。开场之后，访客可以用滚动停在任意一帧。

### 用中文招牌和宋体收尾

「永安百貨」「老茶館」「大世界」「老正興」「光明戲院」等竖向招牌借用了海派商业街的视觉语言。导航用简体中文，保留街巷、曲乐、茶馆、旅宿、沪上手记和联系六个入口。石台在夜景接近完成时才升入视野，顶部最终停在距视口顶端 **79.9%** 的位置。石台的暖光、花岗岩和宋体「夜上海」在最后一幕形成清晰的视觉焦点。

## 可商业化的应用场景

这些场景复用「揭幕 → 浏览 → 行动」的页面结构。商业版可更换店面、招牌和主题素材，并把入口接入实际业务。

| 领域 | 可做成的产品 | 可承接的用户行动 |
| --- | --- | --- |
| 奶茶、咖啡与餐饮 | 海派茶饮新品页、怀旧菜单或门店开业页，以店门揭幕展示饮品和包装。 | 查看菜单、领券、导航到店、点单 |
| 酒店、文旅与城市街区 | 历史街区导览、夜游路线、酒店品牌页，用昼夜对照呈现两种游览体验。 | 浏览路线、查询房态、预约导览、购买联票 |
| 曲艺、戏剧与夜间活动 | 戏院主题页、音乐会预告或复古主题夜活动页，用亮起的招牌引出演出信息。 | 查看排期、领取早鸟票、购票 |
| 零售、电商与品牌联名 | 海派品牌联名、限定系列发布或独立品牌专题，按切片排布产品和配色的出场顺序。 | 查看新品、登记到货通知、预约或购买 |
| 展览、博物馆与数字艺术 | 城市记忆展、线上展厅入口或馆内大屏，先用街景入夜做叙事引子。 | 查询场次、预约参观、查看展品 |
| 广告代理与品牌设计服务 | 定制动效首屏，或把可替换的场景、字体和按钮整理成可配置模板。 | 观看提案演示、咨询定制、采购运营服务 |

可按**定制开发、模板授权、活动换版与运营维护**交付。单次发布可将素材和动效作为一个活动页交付，有多季活动的品牌可以复用同一套结构，每期更换日夜图、标题和入口。

### 奶茶新品活动示例

1. **开场**。将石库门换成品牌门头，让主打饮品或季节限定包装在揭幕时进入视野。
2. **浏览**。用街景变化带出新品口味和限时信息，在首屏导航保留点单入口，也可在夜景石台上放置购买按钮。
3. **衡量**。与常规活动页比较加载时间、点单按钮点击率和订单转化率，再据此调整动效时长及入口位置。

当前演示中的导航为占位链接。点单、券码、票务、支付、预约和统计可通过品牌已有的服务接入。

## 技术实现

- 原生 HTML、CSS 和 JavaScript。用 `260svh` 滚动轨道和粘性首屏将滚动位置映射到画面进度。
- **日夜两张纹理。** WebGL2 使用同一组纹理坐标采样日景和夜景。八片全高网格在各自位置完成开场平移，落位后继续参与同一次绘制。抬升幅度随各列与画面中心的距离平滑递增，片与片在交界处衔接。
- **动画控制。** 开场使用按时间读取的逐帧曲线。开场完成后，滚动位置驱动夜景混合、画面抬升和石台入场。临界阻尼弹簧平滑跟随滚动，停稳后休眠。
- **响应式与降级。** 视口变化后重算裁切和位移，设备像素比最高取 2。WebGL2 不可用时使用逐片 Canvas，图片解码失败或超过 9 秒时显示已加载的整图。
- 遵循系统的「减少动态效果」设置，直接显示展开后的街景，滚动位置直接映射到昼夜过渡。

## 本地预览

下载或克隆仓库，在仓库根目录运行下面的命令，然后打开 [本地预览](http://127.0.0.1:8765/)。浏览器通过 HTTP 加载 JavaScript 模块，运行前无需安装前端依赖或执行构建。

```bash
python -m http.server 8765 --bind 127.0.0.1
```

## 项目文件

- [`index.html`](./index.html) 定义首屏结构和中文导航。
- [`noche.css`](./noche.css) 定义排版、层级与响应式样式。
- [`noche.js`](./noche.js) 管理资源、开场关键帧和滚动状态。
- [`street.js`](./street.js) 定义街景网格、着色器和 Canvas 降级渲染。
- [`assets/shanghai`](./assets/shanghai) 存放同尺寸的日景与夜景、石库门和石台，四张 WebP 合计约 1.62 MB。
- [`assets/cover.png`](./assets/cover.png) 为 1440 × 900 的夜景页面截图。[`assets/previews`](./assets/previews) 保存揭幕和白昼画面。

街景为对 1930 年代老上海的生成式演绎。标题使用自托管的 Noto Serif SC 字体子集，许可文本见 [OFL](./fonts/noto-serif-sc-OFL.txt)。预览所用图像与标题字体都在仓库内，打开后无需登录或连接外部图源。可将同一组静态文件部署到任意静态托管服务。

<details>
<summary>内置 ImageGen 素材生成提示词</summary>

**日景**

```text
Use case: historical-scene. Website image plate, 3:2 landscape. A richly detailed, photoreal cinematic still of a bustling old Shanghai commercial street circa 1935, ground-level and precisely symmetrical one-point perspective, from the middle of a broad street. The vanishing point is exactly at image center (50%, 50%). Tall 1920s–30s Shanghai Sino-European Art Deco department stores, protruding vertical signs, red-brown brick Shikumen lanes and carved gray stone trim, a tram on the tracks in the middle distance, a few rickshaws and pedestrians in period clothing. Warm but soft overcast afternoon daylight, warm ivory gray, red brick and subtle jade; faded muted colors without an overall sepia tint. Strong depth, near buildings reach both image edges and are distinct, light clear sky wedge above. Daytime signs are painted, with old Shanghai marquee details ready to light up later. Show these exact and correctly formed Chinese shop names and no other legible text: "永安百货" as a prominent vertical sign near x=22%, "老茶馆" near x=34%, "大世界" near x=42%, "绸缎庄" near x=59%, "老正兴" near x=66% and "光明戏院" as a prominent vertical sign near x=78%. Keep characters together and legible, signs naturally attached to buildings. Full-bleed artwork, no modern towers or vehicles, no western street signs, no English lettering, no watermark, no advertising overlay, no borders. Perfectly vertical architecture. Premium cinematic production design, realistic film textures, no painted or illustrated look.
```

**夜景**

```text
Use case: lighting-weather. Edit the supplied 3:2 old Shanghai street still; generate the SAME composition at vivid deep blue hour. This is a DAY–NIGHT MATCH PLATE for an interactive dissolve, so geometry must match the reference pixel for pixel. Lock crop, exact view, canvas aspect, camera, the vanishing point, positions and sizes of buildings, doors and windows, all text and sign boards, angle of tram rails, tram itself, street and pedestrians. Absolutely no new sign boards, objects, or other alterations. Only relight: sky becomes rich deep ink blue with barely visible clouds. Windows and storefronts fill with delicate tungsten amber, practical border bulbs and retro neon tube highlights light up the exact existing lettering on the plaques 永安百貨, 老茶館, 大世界, 綢緞庄, 老正興, 光明戲院. Preserve the existing authentic traditional Chinese letterforms and legibility. Mix warm honey amber and a few vermilion highlights with the blue shadows. Give the EXISTING stone pavement a restrained damp glimmer that reflects the existing lamps, preserve all rails and all details. People remain where they are with warm rim light. Classic cinematic 1930s Shanghai historical night still, richly exposed and legible details in the building shadows, full bleed 3:2, no borders, no UI, no text overlay. Preserve details and coordinates for motion matching.
```

**石库门**

```text
Use case: historical-scene. Landscape 3:2 front-facing background plate for a split-to-reveal website intro. A single narrow, stacked, meticulously symmetrical 1930s Shanghai 石库门 Shikumen red-brown brick facade with charcoal stone trim, Art Deco lintels, deeply inset dark walnut doors and black metal balconies. An elegant row of jade-black painted wood windows above. No lettering. The facade spans ONLY the middle 44 percent of this picture from x=28% to x=72%. Completely flat straight architectural elevation, dead-on and centered on the perfectly vertical x=50% seam between the left and right halves of the double door and all of the facade. Facade extends to and past the top and bottom edges, no roof or ground visible. Exactly plain and evenly lit warm pale paper background (#ebe1d7) to the left and right, with only very subtle matte grain, no other buildings, no horizon, no gradients, and no shadows or spill outside the building bounds. Textural high-fidelity cinematic photography, warm daylight, no people, no typography, no logos, no borders.
```

**石台**

```text
Use case: photorealistic-natural. Very wide 2.35:1 landscaping texture plate for a website. Topmost 7 percent of this image is a single roughly textured, weathered Shanghai granite sidewalk curb stretching precisely horizontally from left edge to right edge, slight silver warm charcoal grey. Under the curb is a near-black graphite granite wall with subtle raised traditional Shanghai Art Deco pilasters and only a few tiny warm brass lamps on the left half. The right two thirds should be nearly black with quiet texture kept free for a real website headline. Front elevation, dead-on with no perspective tilt. No objects above the curb, no margin above the curb, no sky, no text or symbols. High-end period cinematic texture and realistic soft reflected warm light.
```

</details>
