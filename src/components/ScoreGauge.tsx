interface ScoreGaugeProps {
  score: number; // 0-100
}

export default function ScoreGauge({ score }: ScoreGaugeProps) {
  const radius = 45;
  const circunferencia = 2 * Math.PI * radius;
  const progreso = (score / 100) * circunferencia;

  const colorTexto =
    score >= 70 ? "text-green-500" : score >= 40 ? "text-yellow-500" : "text-red-500";

  return (
    <div className="relative h-32 w-32">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          strokeWidth="8"
          fill="none"
          stroke="currentColor"
          className="text-white/15"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          strokeWidth="8"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={circunferencia - progreso}
          className={colorTexto}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-bold">{score}</span>
      </div>
    </div>
  );
}
