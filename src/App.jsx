import React, { useState } from "react";

export default function App() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pdfName, setPdfName] = useState("converted-images");
  const [pdfBlobUrl, setPdfBlobUrl] = useState("");

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []);

    const validFiles = files.filter((file) =>
      file.type.startsWith("image/")
    );

    if (!validFiles.length) {
      alert("Please upload valid image files.");
      return;
    }

    const imagePromises = validFiles.map((file) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          resolve({
            file,
            preview: reader.result,
          });
        };

        reader.onerror = () => {
          reject(new Error("Failed to read image file."));
        };

        reader.readAsDataURL(file);
      });
    });

    Promise.all(imagePromises)
      .then((imgs) => {
        setImages((prev) => [...prev, ...imgs]);
      })
      .catch((error) => {
        console.error(error);
        alert("Error while loading images.");
      });
  };

  const removeImage = (indexToRemove) => {
    setImages((prev) =>
      prev.filter((_, index) => index !== indexToRemove)
    );
  };

  const convertToPDF = async () => {
    if (!images.length) {
      alert("Please upload at least one image.");
      return;
    }

    setLoading(true);

    try {
      const { jsPDF } = await import("jspdf");

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      for (let i = 0; i < images.length; i++) {
        const img = images[i];

        const image = new window.Image();
        image.src = img.preview;

        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = reject;
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        const imgWidth = image.width;
        const imgHeight = image.height;

        const ratio = Math.min(
          pageWidth / imgWidth,
          pageHeight / imgHeight
        );

        const finalWidth = imgWidth * ratio;
        const finalHeight = imgHeight * ratio;

        const x = (pageWidth - finalWidth) / 2;
        const y = (pageHeight - finalHeight) / 2;

        if (i > 0) {
          pdf.addPage();
        }

        const imageType = img.file.type.includes("png")
          ? "PNG"
          : "JPEG";

        pdf.addImage(
          img.preview,
          imageType,
          x,
          y,
          finalWidth,
          finalHeight
        );
      }

      const safePdfName = pdfName.trim() || "converted-images";

      const pdfBlob = pdf.output("blob");
      const blobUrl = URL.createObjectURL(pdfBlob);

      setPdfBlobUrl(blobUrl);

      pdf.save(`${safePdfName}.pdf`);
    } catch (error) {
      console.error(error);
      alert("Failed to create PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-6xl bg-zinc-900 rounded-3xl shadow-2xl p-8 border border-zinc-700">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-4">
            Image to PDF Converter
          </h1>

          <p className="text-zinc-400 text-lg">
            Convert images into high-quality PDF files instantly.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <div className="bg-zinc-800 rounded-2xl p-6 border border-zinc-700">
            <h2 className="text-2xl font-semibold mb-5">
              Upload Images
            </h2>

            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFiles}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 cursor-pointer"
            />

            <div className="mt-5">
              <label className="block mb-2 text-sm text-zinc-400">
                PDF File Name
              </label>

              <input
                value={pdfName}
                onChange={(e) => setPdfName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 outline-none focus:border-white"
                placeholder="Enter PDF name"
              />
            </div>

            <button
              onClick={convertToPDF}
              disabled={loading}
              className="w-full mt-6 bg-white text-black font-semibold py-3 rounded-xl hover:scale-[1.02] transition-transform disabled:opacity-50"
            >
              {loading ? "Converting..." : "Convert to PDF"}
            </button>

            {pdfBlobUrl && (
              <a
                href={pdfBlobUrl}
                download={`${pdfName || "converted-images"}.pdf`}
                className="block text-center w-full mt-4 bg-green-500 text-black font-semibold py-3 rounded-xl hover:scale-[1.02] transition-transform"
              >
                Download PDF
              </a>
            )}
          </div>

          <div className="bg-zinc-800 rounded-2xl p-6 border border-zinc-700">
            <h2 className="text-2xl font-semibold mb-5">
              Image Preview ({images.length})
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-2">
              {images.map((img, index) => (
                <div
                  key={index}
                  className="bg-zinc-900 rounded-xl overflow-hidden border border-zinc-700 relative"
                >
                  <img
                    src={img.preview}
                    alt={`preview-${index}`}
                    className="w-full h-48 object-cover"
                  />

                  <button
                    onClick={() => removeImage(index)}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white text-xs px-3 py-1 rounded-lg"
                  >
                    Remove
                  </button>

                  <div className="p-3 text-xs text-zinc-400 truncate">
                    Page {index + 1} • {img.file.name}
                  </div>
                </div>
              ))}

              {!images.length && (
                <div className="col-span-2 text-center text-zinc-500 py-20 border border-dashed border-zinc-700 rounded-2xl">
                  Upload images to preview them here.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 bg-zinc-800 rounded-2xl p-6 border border-zinc-700">
          <h3 className="text-2xl font-semibold mb-5 text-center">
            PDF to Word Converter
          </h3>

          <div className="flex flex-col items-center gap-4">
            <input
              type="file"
              accept="application/pdf"
              className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl p-3 cursor-pointer"
            />

            <button
              onClick={() =>
                alert(
                  "PDF to Word conversion requires backend/API integration like LibreOffice or CloudConvert API."
                )
              }
              className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl transition-transform hover:scale-[1.02]"
            >
              Convert PDF to Word
            </button>

            <p className="text-zinc-400 text-sm text-center max-w-xl">
              Frontend UI for PDF to Word conversion is ready. To fully convert PDF into editable DOCX files, connect a backend service or API.
            </p>
          </div>
        </div>

        <div className="mt-8 bg-zinc-800 rounded-2xl p-5 border border-zinc-700">
          <h3 className="text-xl font-semibold mb-4">Features</h3>

          <div className="grid md:grid-cols-3 gap-4 text-zinc-300">
            <div className="bg-zinc-900 rounded-xl p-4 text-center">
              ⚡ Fast Image to PDF
            </div>

            <div className="bg-zinc-900 rounded-xl p-4 text-center">
              🖼️ Multiple Image Support
            </div>

            <div className="bg-zinc-900 rounded-xl p-4 text-center">
              📄 PDF Download + PDF to Word
            </div>
          </div>
        </div>

        <div className="mt-6 text-center text-zinc-500 text-sm">
          Supported formats: JPG, PNG, JPEG, WEBP
        </div>
      </div>
    </div>
  );
}
