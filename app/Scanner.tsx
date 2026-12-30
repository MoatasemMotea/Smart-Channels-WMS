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
      if (!Detector) throw Error();
      const scanner = new Detector();
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      if (stop) return clean();
      const video = ref.current!;
      video.srcObject = stream;
      await video.play();
      async function read() {
        if (stop) return;
        const found = await scanner.detect(video).catch(() => []);
        if (stop) return;
        if (found[0]?.rawValue) {
          clean();
          callback.current(found[0].rawValue.trim());
          return;
        }
        timer = window.setTimeout(read, 250);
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
