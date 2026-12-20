// 3. 页面
  await write(path.join(OUT, 'index.html'), buildHomePage(posts));
  await write(path.join(OUT, 'archives.html'), buildArchivesPage(posts));
  await write(path.join(OUT, 'tags.html'), buildTagsPage());
  await write(path.join(OUT, 'music.html'), buildMusicPage(posts));
  await write(path.join(OUT, 'video.html'), buildVideoPage());
  await write(path.join(OUT, 'gallery.html'), buildGalleryPage());
  await write(path.join(OUT, 'tools.html'), buildToolsPage());
  await write(path.join(OUT, 'about.html'), buildAboutPage());
  await write(path.join(OUT, '404.html'), build404Page());
  ok('生成页面：首页 / 归档 / 标签 / 音乐 / 视频 / 相册 / 工具 / 关于 / 404');

  for (const p of pub) {
    await write(path.join(OUT, 'post', p.slug + '.html'), buildPostPage(p));
  }
  ok(`生成文章页：${pub.length} 个（post/*.html）`);

  // 4. 数据与订阅
  await write(path.join(OUT, 'assets/js/posts-data.js'), postsDataJS(posts));
  await write(path.join(OUT, 'assets/js/site-data.js'), siteDataJS());
  await write(path.join(OUT, 'assets/js/photos-data.js'), photosJS());
  await write(path.join(OUT, 'assets/js/videos-data.js'), videosJS());
  await write(path.join(OUT, 'search-index.json'), searchIndex(posts));
  await write(path.join(OUT, 'feed.xml'), rss(posts));
  await write(path.join(OUT, 'sitemap.xml'), sitemap(posts));
  await write(path.join(OUT, 'robots.txt'), robots());
  ok('生成数据：posts-data / site-data / photos-data / videos-data / search-index / feed.xml / sitemap.xml / robots.txt');

  // 5. 骨架里那些「示例文章」不该出现在真实构建里 —— 若 posts/ 为空给个提示
  if (!pub.length) warn('posts/ 里还没有文章，首页会是空的。去 posts/ 建一个 .md 试试。');

  console.log(`\n  \x1b[32m✓ 构建完成\x1b[0m  ${((Date.now() - t0) / 1000).toFixed(2)}s  →  \x1b[1mdist/\x1b[0m\n`);

  if (process.argv.includes('--serve')) serve(OUT, Number(process.env.PORT) || 4321);
}

main().catch(e => { console.error('\n  \x1b[31m✗ 构建失败\x1b[0m', e, '\n'); process.exit(1); });
