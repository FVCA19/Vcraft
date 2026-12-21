// Trang truy xuất độc lập để quét mã trên mạng LAN khi chưa build giao diện.
function escape(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function renderBatch(batch) {
  const photos = images => images.map(image =>
    `<img loading="lazy" src="${escape(image.mediumUrl)}" alt="${escape(image.altText)}">`).join('');
  return `<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(batch.name)} · vCraft</title>
<style>
body{max-width:640px;margin:auto;padding:32px 6%;background:#fcf8ef;color:#35291e;font:16px/1.6 system-ui}
header{border-bottom:1px solid #d8cbb6;padding-bottom:14px;display:flex;justify-content:space-between}
h1,h2,b{font-family:Georgia,serif;color:#723529}h1{font-size:2.3rem;line-height:1.2;margin-bottom:6px}
time,small{color:#705636}ol{list-style:none;border-left:1px solid #bd9460;padding-left:20px}
li{position:relative;padding:0 0 20px}li:before{content:'';position:absolute;left:-26px;top:8px;
background:#914830;width:11px;height:11px;border-radius:50%}img{width:100%;border-radius:10px}
p{white-space:pre-line}body{overflow-wrap:anywhere}
</style><header><b>vCraft · Vạn Phúc</b><small>${escape(batch.code)}</small></header>
<main><h1>${escape(batch.name)}</h1>${escape(batch.workshop.name)}
<p>${escape(batch.story)}</p>${batch.coverImage ? photos([batch.coverImage]) : ''}
<h2>Nhật ký sản xuất</h2><ol>${batch.milestones.map(m =>
    `<li><time>${m.happenedOn.split('-').reverse().join('/')}</time><br><strong>${escape(m.title)}</strong>
    <p>${escape(m.description)}</p>${photos(m.images)}</li>`).join('')}</ol>
${batch.milestones.length ? '' : 'Xưởng chưa ghi mốc sản xuất.'}
${batch.products.length ? '<h2>Sản phẩm cùng lô</h2>' : ''}
${batch.products.map(p => `<p>${escape(p.name)}</p>`).join('')}</main></html>`;
}
