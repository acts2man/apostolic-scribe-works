import { useRef, useEffect } from "react";

interface AudioWaveformProps {
  stream: MediaStream;
  color?: string;
}

export default function AudioWaveform({ stream, color = "hsl(var(--accent))" }: AudioWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    source.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const barCount = 40;
    const barWidth = canvas.width / barCount;

    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < barCount; i++) {
        const dataIndex = Math.floor((i / barCount) * bufferLength);
        const value = dataArray[dataIndex] / 255;
        const barHeight = Math.max(2, value * canvas.height * 0.9);

        const x = i * barWidth + barWidth * 0.15;
        const y = (canvas.height - barHeight) / 2;
        const w = barWidth * 0.7;

        ctx.fillStyle = color;
        ctx.globalAlpha = 0.4 + value * 0.6;
        ctx.beginPath();
        ctx.roundRect(x, y, w, barHeight, 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      source.disconnect();
      audioCtx.close();
    };
  }, [stream, color]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={40}
      className="flex-1 max-w-[240px] h-10 rounded-lg"
    />
  );
}
