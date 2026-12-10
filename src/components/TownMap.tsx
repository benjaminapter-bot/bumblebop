import { useEffect, useRef, useState } from "react";
import townData from "../world/brighton.json";
import { Credits } from "./Credits";

export function TownMap({ name, onClose }: { name: string; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [credits, setCredits] = useState(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const width = canvas.width;
    const height = canvas.height;
    const scaleX = width / 110;
    const scaleY = height / 78;
    ctx.fillStyle = "#cfe8b8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#9ed7c2";
    for (const park of townData.parks) fill(ctx, park.p, scaleX, scaleY);
    ctx.fillStyle = "#7ec4d8";
    for (const water of townData.water) fill(ctx, water.p, scaleX, scaleY);
    for (const road of townData.roads) {
      const main = road.r >= 1 || /monroe|elmwood|winton/i.test(road.n);
      ctx.strokeStyle = road.r === 3 ? "#e2b143" : "#3c4148";
      ctx.lineWidth = road.r === 3 ? 2 : main ? 5 : 2.5;
      ctx.beginPath();
      road.p.forEach((point, index) => {
        const x = point[0] * scaleX;
        const y = point[1] * scaleY;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      if (main && road.r !== 3) {
        ctx.strokeStyle = "#f2c14b";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.font = "bold 12px Georgia, serif";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fffaf6";
    ctx.fillStyle = "#2a1840";
    for (const label of townData.labels) {
      if (label.k === "street" || label.k === "trail" || label.k === "place" || label.k === "park" || label.k === "water" || label.k === "library" || label.k === "school" || label.k === "townhall") {
        const lift = (label.n.length % 5) * 11 - 16;
        const lx = label.x * scaleX + 4;
        const ly = label.y * scaleY + lift;
        ctx.strokeText(label.n, lx, ly);
        ctx.fillText(label.n, lx, ly);
      }
    }
    ctx.fillStyle = "rgba(196, 140, 106, 0.9)";
    for (const building of townData.buildings) {
      if (building.p.length < 3) continue;
      ctx.beginPath();
      building.p.forEach((point, index) => {
        const x = point[0] * scaleX;
        const y = point[1] * scaleY;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#9b2c6b";
    for (const shop of townData.shops) ctx.fillRect(shop.x * scaleX - 2, shop.y * scaleY - 2, 4, 4);
    ctx.font = "bold 11px Georgia, serif";
    for (const shop of townData.shops) {
      if (!/joe's brooklyn pizza|cvs pharmacy/i.test(shop.n)) continue;
      ctx.strokeStyle = "#fffaf6";
      ctx.strokeText(shop.n, shop.x * scaleX + 4, shop.y * scaleY);
      ctx.fillStyle = "#2a1840";
      ctx.fillText(shop.n, shop.x * scaleX + 4, shop.y * scaleY);
    }
    const hx = townData.cabin.x * scaleX;
    const hy = townData.cabin.y * scaleY;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 7);
    ctx.lineTo(hx + 6, hy + 2);
    ctx.lineTo(hx - 6, hy + 2);
    ctx.fill();
    ctx.fillStyle = "#5c4a38";
    ctx.fillText(`${name}'s cabin`, hx + 8, hy);
    const barn = townData.barns[0];
    if (barn) ctx.fillText("Farm", barn[0] * scaleX, barn[1] * scaleY);
  }, [name]);
  if (credits) return <Credits onClose={() => setCredits(false)} />;
  const cornerShops = townData.shops.filter((shop) => Math.hypot(shop.x - townData.center.x, shop.y - townData.center.y) < 18);
  return (
    <div className="panel town-map" data-testid="town-map">
      <div className="town-map-head">
        <h2>Brighton</h2>
        <button className="btn" type="button" onClick={() => setCredits(true)}>Credits</button>
        <button className="btn ghost" type="button" onClick={onClose}>Close</button>
      </div>
      <canvas ref={canvasRef} width={720} height={520} />
      <p className="map-key">Pink dots are real shops. The house is {name}'s cabin.</p>
      <div className="shop-list">
        {cornerShops.map((shop) => <span key={`${shop.n}-${shop.x}`}>{shop.n}</span>)}
      </div>
    </div>
  );
}

function fill(ctx: CanvasRenderingContext2D, pts: number[][], scaleX: number, scaleY: number) {
  if (pts.length < 3) return;
  ctx.beginPath();
  pts.forEach((point, index) => {
    const x = point[0] * scaleX;
    const y = point[1] * scaleY;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
}
