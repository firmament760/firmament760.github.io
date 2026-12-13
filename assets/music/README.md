把你的音频文件放在这个目录里。

## 三步加上一首歌

1. 把 `你的歌.mp3`（也支持 `.m4a` / `.ogg` / `.wav`）拷进本目录
2. 打开 `assets/js/playlist.json`，在 `tracks` 里加一条：

```json
{
  "title": "歌名",
  "artist": "演唱者",
  "src": "assets/music/你的歌.mp3",
  "cover": "assets/img/cover-1.svg",
  "duration": 224,
  "note": "一句想说的话，可不填"
}
```

3. `npm run build` 然后推送，完事。

## 正文里插入

```markdown
:::music 0
这句会作为备注显示在歌手名后面
:::

:::playlist 我的歌单
0,2,4
:::
```

数字是 `playlist.json` 里 `tracks` 的下标，从 0 开始。

## 几点提醒

- **`src` 留空字符串** = 演示模式：播放器 UI 正常动、进度正常走，但不发声。方便先排版后补音频。
- **`duration` 可以不填**，浏览器读到元数据后会自动补上；填了能在音频加载前就显示正确时长。
- **体积**：GitHub 单文件软上限 50MB，仓库整体建议控制在 1GB 以内。一首 3 分钟的 128kbps mp3 约 3MB。
- **也可以填外链**：`src` 直接写 `https://` 开头的地址即可。
- **版权**：请只上传自己创作、已获授权或公有领域的音频。

## 这个 README 可以删

目录需要有个文件 GitHub 才会保留，所以留着它。你放了第一首歌之后，删掉它也没关系。
