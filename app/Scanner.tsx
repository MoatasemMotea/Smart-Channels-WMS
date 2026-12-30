import { useEffect, useRef, useState } from "react";
type Detector = {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
};
export function Scanner({
  en,
  accept,
}: {
  en: boolean;
  accept: (s: string) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, set] = useState(false);
  const callback = useRef(accept);
  callback.current = accept;
  useEffect(() => {
    let stop = false,
      stream: MediaStream | undefined,
      timer: number;
    const clean = () => {
      stop = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    async function start() {
      const Detector = (
        window as unknown as { BarcodeDetector?: new () => Detector }
      ).BarcodeDetector;
      const scanner = Detector ? new Detector() : null;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const decode = scanner ? null : (await import("jsqr")).default;
      if (stop) return;
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      if (stop) return clean();
      const video = ref.current!;
      video.srcObject = stream;
      await video.play();
      async function read() {
        if (stop) return;
        let code = "";
        if (scanner)
          code =
            (await scanner.detect(video).catch(() => []))[0]?.rawValue || "";
        else if (decode && video.videoWidth) {
          const w = (canvas.width = Math.min(video.videoWidth, 900));
          const h = (canvas.height = Math.round(
            (w * video.videoHeight) / video.videoWidth,
          ));
          ctx.drawImage(video, 0, 0, w, h);
          code = decode(ctx.getImageData(0, 0, w, h).data, w, h)?.data || "";
        }
        if (stop) return;
        if (code) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          video.poster = canvas.toDataURL("image/jpeg");
          video.srcObject = null;
          clean();
          callback.current(code.trim());
          return;
        }
        timer = window.setTimeout(
          () =>
            read().catch(() => {
              if (!stop) set(true);
              clean();
            }),
          250,
        );
      }
      await read();
    }
    start().catch(() => {
      if (!stop) set(true);
      clean();
    });
    return clean;
  }, []);
  return failed ? (
    <p>
      {en
        ? "Camera scanning unavailable. Type the code or use a USB scanner."
        : "المسح بالكاميرا غير متاح. اكتب الرمز أو استخدم القارئ."}
    </p>
  ) : (
    <video
      playsInline
      muted
      ref={ref}
      style={{ width: "100%", maxHeight: 260 }}
    />
  );
}
