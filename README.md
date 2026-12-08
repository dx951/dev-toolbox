# 开发者工具箱 DevToolbox

给独立开发者用的免费小工具集：**极简、离线可用、无广告**，打开即用，无需注册。

## 功能

1. **🕐 时间戳转换**：自动识别秒 / 毫秒时间戳，展示本地时间、UTC ISO 字符串与相对时间；支持日期时间反向转换为秒 / 毫秒。
2. **🧩 JSON 格式化**：格式化（2 空格缩进）与压缩，解析失败时中文提示并尽量定位出错行，实时统计字符数、UTF-8 字节数、行数。
3. **🔍 正则测试**：实时高亮所有匹配，支持 g / i / m / s / u 标志位，列出前 100 个匹配。
4. **🔳 二维码生成**：文本 / 网址生成 PNG 二维码并支持下载。
5. **🔐 Base64 编解码**：UTF-8 安全编解码，完美支持中文与 Emoji。
6. **🔗 URL 编解码**：encodeURIComponent / decodeURIComponent 编解码，粘贴完整 URL 一键解析查询参数为表格。

## 技术栈

原生 HTML + CSS + 原生 JavaScript（ES2019），无框架、无构建工具、无 npm 依赖、无 jQuery，不加载任何统计 / 跟踪脚本、外部字体或图标库。

唯一的外部资源是二维码库 [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（通过 jsDelivr CDN 加载）。离线环境下二维码工具不可用（页面会给出中文提示），其余五个工具完全离线可用。

## 本地使用

直接双击 `index.html` 即可在浏览器中打开使用（file:// 协议）。

也可以启动本地 HTTP 服务器：

```bash
python -m http.server 8000
```

然后访问 <http://localhost:8000/>。

## 部署到 GitHub Pages

1. 把整个目录的内容上传到 GitHub 仓库（例如 `dev-toolbox`）；
2. 打开仓库页面 → **Settings** → **Pages**；
3. Source 选择 **Deploy from a branch**，分支选择 `main`，目录选择 `/ (root)`；
4. 保存后等待构建完成，即可通过 `https://dx951.github.io/dev-toolbox/` 访问。

## 赞助

本项目完全免费、开源。如果它帮到了你，欢迎通过爱发电支持：

<https://afdian.com/a/REPLACE_ME>

> 发布前请把链接中的 `REPLACE_ME` 替换为你的爱发电主页用户名（`index.html` 页脚与 `.github/FUNDING.yml` 中的占位链接也要一并替换）。

## License

[MIT](./LICENSE) © 2026 DevToolbox contributors
