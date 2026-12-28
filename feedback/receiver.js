// Steht im Build direkt in app.html: nimmt die Dateien der Hülle an und startet damit die App.
addEventListener('message', function receive(event) {
  if (event.source !== parent || event.data?.type !== 'files') {
    return
  }
  removeEventListener('message', receive)
  const { script, styles, images } = event.data
  const urls = {}
  for (const name of Object.keys(images)) {
    urls[name] = URL.createObjectURL(images[name])
  }
  window.feedbackImage = (name) => urls[name] ?? ''
  for (const [tag, text] of [
    ['style', styles],
    ['script', script],
  ]) {
    const element = document.createElement(tag)
    element.textContent = text
    document.head.append(element)
  }
})
