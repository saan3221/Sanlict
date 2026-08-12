// Combine the user's HTML / CSS / JS into a single standalone HTML document
// suitable for an iframe srcDoc (and for deployment as index.html).
//
// The CSS is injected into a <style> tag and the JS into a <script> at the end
// of <body>. If the user's HTML already contains a full document (<html> or
// <body>), we splice the style/script into it; otherwise we wrap the markup in
// a minimal document shell.

function styleBlock(css) {
  return css && css.trim() ? `<style>\n${css}\n</style>` : ''
}

function scriptBlock(js) {
  return js && js.trim() ? `<script>\n${js}\n</script>` : ''
}

export function buildSrcDoc({ html = '', css = '', js = '' } = {}) {
  const style = styleBlock(css)
  const script = scriptBlock(js)

  const hasHtml = /<html[\s>]/i.test(html)
  const hasBody = /<body[\s>]/i.test(html)

  if (hasHtml || hasBody) {
    let doc = html

    // Inject styles: prefer inside <head>, else right after <body>, else prepend.
    if (style) {
      if (/<\/head>/i.test(doc)) {
        doc = doc.replace(/<\/head>/i, `${style}\n</head>`)
      } else if (/<body[^>]*>/i.test(doc)) {
        doc = doc.replace(/(<body[^>]*>)/i, `$1\n${style}`)
      } else {
        doc = `${style}\n${doc}`
      }
    }

    // Inject scripts: prefer before </body>, else append.
    if (script) {
      if (/<\/body>/i.test(doc)) {
        doc = doc.replace(/<\/body>/i, `${script}\n</body>`)
      } else {
        doc = `${doc}\n${script}`
      }
    }

    return doc
  }

  // Bare markup: wrap in a minimal document.
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
${style}
</head>
<body>
${html}
${script}
</body>
</html>`
}

export default buildSrcDoc
