/* BNX DSR share helper — send DSR JPG to ANY WhatsApp chat/group (normal groups included).
   Meta Cloud API can only post into groups created by the business number.
   This path uses the phone/PC's own WhatsApp, so no API, no group limit.
   Usage: bnxShareDsr(blob, 'DSR_2026-12-01.jpg', 'Hashtag Siliguri DSR 01/12/2026') */
(function (g) {
  'use strict';

  function bnxToast_(msg) {
    try {
      if (typeof g.showToast === 'function') return g.showToast(msg);
      if (typeof g.toast === 'function') return g.toast(msg);
    } catch (e) {}
    try { console.log('[DSR share]', msg); } catch (e) {}
  }

  function bnxDownloadBlob_(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  // canvas -> JPG blob, scaled so WhatsApp keeps text sharp (min 1600px wide)
  g.bnxCanvasToJpgBlob = function (canvas, quality) {
    return new Promise(function (resolve, reject) {
      var c = canvas;
      if (canvas.width < 1600) {
        var k = 1600 / canvas.width;
        c = document.createElement('canvas');
        c.width = Math.round(canvas.width * k);
        c.height = Math.round(canvas.height * k);
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(canvas, 0, 0, c.width, c.height);
      }
      c.toBlob(function (b) { b ? resolve(b) : reject(new Error('JPG build failed')); },
        'image/jpeg', quality || 0.95);
    });
  };

  g.bnxShareDsr = async function (blob, fileName, caption) {
    fileName = fileName || 'DSR.jpg';
    var file = new File([blob], fileName, { type: 'image/jpeg' });

    // 1) Phone: native share sheet -> user picks any WhatsApp chat or group
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], text: caption || '' });
        return 'shared';
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }

    // 2) Desktop: copy image to clipboard, open WhatsApp Web, user pastes (Ctrl+V) in the group
    try {
      if (navigator.clipboard && g.ClipboardItem) {
        var png = blob;
        if (blob.type !== 'image/png') {
          png = await new Promise(function (res, rej) {
            var img = new Image();
            img.onload = function () {
              var c = document.createElement('canvas');
              c.width = img.naturalWidth; c.height = img.naturalHeight;
              c.getContext('2d').drawImage(img, 0, 0);
              c.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png');
            };
            img.onerror = rej;
            img.src = URL.createObjectURL(blob);
          });
        }
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
        window.open('https://web.whatsapp.com/', '_blank', 'noopener');
        bnxToast_('Image copied. Open the group in WhatsApp Web and press Ctrl+V, then Send.');
        return 'clipboard';
      }
    } catch (e) { /* fall through */ }

    // 3) Last resort: download, user attaches manually
    bnxDownloadBlob_(blob, fileName);
    window.open('https://web.whatsapp.com/', '_blank', 'noopener');
    bnxToast_('JPG downloaded. Attach it in WhatsApp.');
    return 'downloaded';
  };
})(window);
