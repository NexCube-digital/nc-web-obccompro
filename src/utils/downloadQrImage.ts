export default async function downloadQrImage(source: string, fileName: string) {
  let objectUrl = "";

  try {
    const response = await fetch(source);
    if (!response.ok) throw new Error("QR image could not be fetched");
    objectUrl = URL.createObjectURL(await response.blob());
  } catch {
    const fallbackLink = document.createElement("a");
    fallbackLink.href = source;
    fallbackLink.download = fileName;
    fallbackLink.target = "_blank";
    fallbackLink.rel = "noopener noreferrer";
    fallbackLink.click();
    return;
  }

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}