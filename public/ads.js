// Standalone Monetag zones. Do not also load either MultiTag bundle.
if (['hao123.best', 'www.hao123.best'].includes(location.hostname)) {
  const placements = [
    // In-Page Push
    ['https://nap5k.com/tag.min.js', { 'data-zone': '10693855' }],
    // Vignette Banner
    ['https://n6wxm.com/vignette.min.js', { 'data-zone': '10582386' }],
    // Push Notifications — keep the zone in sync with /sw.js.
    ['https://5gvci.com/act/files/tag.min.js?z=10582389', { 'data-cfasync': 'false' }]
  ];
  for (const [src, attributes] of placements) {
    if (document.querySelector(`script[src="${src}"]`)) continue;
    const tag = document.createElement('script');
    for (const [key, value] of Object.entries(attributes)) tag.setAttribute(key, value);
    tag.async = true;
    tag.src = src;
    document.head.append(tag);
  }
}
