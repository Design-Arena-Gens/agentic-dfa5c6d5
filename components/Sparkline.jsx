export default function Sparkline({ data }){
  const width = 120;
  const height = 36;
  if (!data || data.length === 0) return <svg className="spark" width={width} height={height} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const norm = (v)=> max===min? height/2 : height - ((v - min) / (max - min)) * (height - 6) - 3;
  const step = width / Math.max(1, data.length - 1);
  const d = data.map((v,i)=> `${i===0?"M":"L"}${i*step},${norm(v)}`).join(" ");
  const last = data[data.length-1];
  const prev = data[0];
  const up = last >= prev;
  const stroke = up ? "#34d399" : "#f87171";
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <path d={d} fill="none" stroke={stroke} strokeWidth="2" />
    </svg>
  );
}
