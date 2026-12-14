import { useMemo, useState } from 'react';
import { ArrowRight, Sprout, Info } from 'lucide-react';
import { Link } from 'wouter';

type CropProfile = {
  name: string;
  ph: [number, number];
  rainfall: [number, number];
  temperature: [number, number];
  humidity: [number, number];
  soils: string[];
  note: string;
};

const profiles: CropProfile[] = [
  { name: 'Rice', ph: [5.5, 7], rainfall: [1000, 2000], temperature: [20, 35], humidity: [60, 90], soils: ['clay', 'loam'], note: 'Usually needs reliable water availability and good drainage management.' },
  { name: 'Wheat', ph: [6, 7.5], rainfall: [450, 900], temperature: [10, 25], humidity: [40, 70], soils: ['loam', 'clay'], note: 'Often suited to cooler growing conditions and well-drained fertile soil.' },
  { name: 'Cotton', ph: [5.8, 8], rainfall: [500, 1000], temperature: [21, 30], humidity: [40, 80], soils: ['black', 'loam'], note: 'Needs a sufficiently long warm season; avoid waterlogging.' },
  { name: 'Maize', ph: [5.5, 7.5], rainfall: [500, 800], temperature: [18, 32], humidity: [50, 80], soils: ['loam', 'sandy'], note: 'Performs best with adequate moisture during flowering and grain filling.' },
  { name: 'Chickpea', ph: [6, 8], rainfall: [300, 600], temperature: [15, 25], humidity: [40, 70], soils: ['loam', 'black', 'sandy'], note: 'Generally prefers a cool, relatively dry season and avoids waterlogged soil.' },
  { name: 'Tomato', ph: [5.5, 7.5], rainfall: [400, 800], temperature: [18, 30], humidity: [50, 80], soils: ['loam', 'sandy'], note: 'Needs consistent moisture, sunlight and good drainage.' },
];

const within = (value: number, range: [number, number]) => value >= range[0] && value <= range[1];
const scoreCrop = (crop: CropProfile, values: { ph: number; rainfall: number; temperature: number; humidity: number; soil: string }) => {
  let score = 0;
  let checks = 0;
  for (const [value, range] of [[values.ph, crop.ph], [values.rainfall, crop.rainfall], [values.temperature, crop.temperature], [values.humidity, crop.humidity]] as const) {
    checks += 1;
    if (within(value, range)) score += 1;
    else {
      const distance = value < range[0] ? range[0] - value : value - range[1];
      const tolerance = Math.max((range[1] - range[0]) * 0.35, 1);
      score += Math.max(0, 1 - distance / tolerance) * 0.5;
    }
  }
  checks += 1;
  if (values.soil === 'unknown') score += 0.5;
  else if (crop.soils.includes(values.soil)) score += 1;
  return Math.round((score / checks) * 100);
};

export default function CropRecommendationPage() {
  const [soil, setSoil] = useState('loam');
  const [ph, setPh] = useState('6.5');
  const [rainfall, setRainfall] = useState('700');
  const [temperature, setTemperature] = useState('25');
  const [humidity, setHumidity] = useState('65');
  const [nitrogen, setNitrogen] = useState('');
  const [phosphorus, setPhosphorus] = useState('');
  const [potassium, setPotassium] = useState('');
  const [showResults, setShowResults] = useState(false);
  const valid = [ph, rainfall, temperature, humidity].every(v => v.trim() !== '' && Number.isFinite(Number(v)));
  const results = useMemo(() => profiles.map(crop => ({ ...crop, score: scoreCrop(crop, { soil, ph: Number(ph), rainfall: Number(rainfall), temperature: Number(temperature), humidity: Number(humidity) }) })).sort((a, b) => b.score - a.score), [soil, ph, rainfall, temperature, humidity]);

  return <div className="page-enter">
    <div className="mb-7">
      <p className="text-[11px] font-bold tracking-[.2em] uppercase text-[#788875] mb-2">PLAN YOUR SEASON</p>
      <h1 className="font-serif text-[34px] md:text-[44px] leading-tight">Crop recommendation</h1>
      <p className="text-sm md:text-base leading-6 text-[#68786a] mt-3 max-w-2xl">Enter your field conditions to compare a shortlist of crops using simple agronomic screening ranges.</p>
    </div>
    <div className="grid lg:grid-cols-[.9fr_1.1fr] gap-5 items-start">
      <section className="glass rounded-[26px] p-5 sm:p-6">
        <h2 className="font-serif text-[23px] mb-4">Your field details</h2>
        <div className="space-y-4">
          <label className="block text-sm font-semibold text-[#405c45]">Soil type
            <select value={soil} onChange={e => setSoil(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d5dfcf] bg-white/80 px-3 py-3 text-sm">
              <option value="loam">Loamy</option><option value="black">Black / clayey</option><option value="clay">Clay</option><option value="sandy">Sandy</option><option value="unknown">Not sure</option>
            </select>
          </label>
          <label className="block text-sm font-semibold text-[#405c45]">Soil pH (0–14)
            <input type="number" min="0" max="14" step="0.1" value={ph} onChange={e => setPh(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d5dfcf] bg-white/80 px-3 py-3 text-sm"/>
          </label>
          <label className="block text-sm font-semibold text-[#405c45]">Expected seasonal rainfall (mm)
            <input type="number" min="0" max="10000" value={rainfall} onChange={e => setRainfall(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d5dfcf] bg-white/80 px-3 py-3 text-sm"/>
          </label>
          <label className="block text-sm font-semibold text-[#405c45]">Average growing-season relative humidity (%)
            <input type="number" min="0" max="100" step="1" value={humidity} onChange={e => setHumidity(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d5dfcf] bg-white/80 px-3 py-3 text-sm"/>
          </label>
          <label className="block text-sm font-semibold text-[#405c45]">Average growing-season temperature (°C)
            <input type="number" min="-10" max="60" step="0.5" value={temperature} onChange={e => setTemperature(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d5dfcf] bg-white/80 px-3 py-3 text-sm"/>
          </label>
          <div className="border-t border-[#e1e7dc] pt-4">
            <p className="text-sm font-semibold text-[#405c45] mb-1">Soil nutrients (optional)</p>
            <p className="text-xs text-[#788679] mb-3">Enter N, P and K values from a soil test report, in the units printed on that report.</p>
            <div className="grid grid-cols-3 gap-2">
              {([['Nitrogen', nitrogen, setNitrogen], ['Phosphorus', phosphorus, setPhosphorus], ['Potassium', potassium, setPotassium]] as const).map(([label, value, setter]) => <label key={label} className="text-xs font-semibold text-[#536a56]">{label}<input type="number" min="0" value={value} onChange={e => setter(e.target.value)} placeholder="Optional" className="mt-2 w-full min-w-0 rounded-xl border border-[#d5dfcf] bg-white/80 px-2 py-3 text-sm"/></label>)}
            </div>
          </div>
          <button type="button" disabled={!valid || Number(ph) < 0 || Number(ph) > 14 || Number(rainfall) < 0 || Number(rainfall) > 10000 || Number(temperature) < -10 || Number(temperature) > 60 || Number(humidity) < 0 || Number(humidity) > 100} onClick={() => setShowResults(true)} className="w-full rounded-xl bg-[#315c3d] hover:bg-[#244c34] disabled:opacity-40 text-white px-4 py-3 font-bold text-sm flex items-center justify-center gap-2"><Sprout size={17}/>Find suitable crops</button>
          {!valid && <p className="text-xs text-[#9a553d]" role="alert">Enter valid pH, rainfall and temperature values to continue.</p>}
        </div>
      </section>
      <section className="space-y-4">
        {!showResults ? <div className="glass rounded-[26px] p-7 min-h-[280px] flex flex-col items-center justify-center text-center"><span className="w-14 h-14 rounded-2xl bg-[#e4ecd9] text-[#55734e] grid place-items-center mb-4"><Sprout size={27}/></span><h2 className="font-serif text-[23px]">Your crop shortlist will appear here</h2><p className="text-sm text-[#758174] mt-2 max-w-sm">Add your field details and select “Find suitable crops” to compare six common crops.</p></div> :
          <><div className="glass rounded-[26px] p-5 sm:p-6"><div className="flex items-center gap-2 mb-4"><Sprout size={19} className="text-[#55734e]"/><h2 className="font-serif text-[23px]">Indicative matches</h2></div><div className="space-y-3">{results.map((crop, index) => <article key={crop.name} className="rounded-2xl bg-[#f4f5eb] p-4"><div className="flex justify-between gap-3 items-center"><div><p className="font-semibold text-[#2e4b35]">{index + 1}. {crop.name}</p><p className="text-xs text-[#788679] mt-1">{crop.note}</p></div><span className="text-lg font-bold tabular-nums text-[#426646]">{crop.score}%</span></div><div className="mt-3 h-2 rounded-full bg-[#e1e8d9] overflow-hidden"><div className="h-full rounded-full bg-[#7f9c5d]" style={{ width: crop.score + '%' }}/></div></article>)}</div></div>
          <div className="rounded-2xl border border-[#eadcb5] bg-[#f8f0d8] text-[#715d2d] p-4 text-xs leading-5"><p className="font-bold flex items-center gap-2"><Info size={15}/>Screening estimate, not a guarantee</p><p className="mt-1">These scores compare broad reference ranges for pH, rainfall, temperature, humidity and soil type only. They are not an AI prediction or yield forecast. NPK values are shown for your reference but are not scored because fertilizer interpretation depends on the soil-test method, units, crop variety and local recommendations. Check local season, irrigation, variety, pests, market and advice from your Krishi Vigyan Kendra or agriculture officer before planting.</p></div>
          <button type="button" onClick={() => setShowResults(false)} className="text-sm font-bold text-[#456348] underline">Edit field details</button></>
        }
        <Link href="/crops" className="inline-flex items-center gap-2 text-sm font-bold text-[#456348] no-underline">Browse crop guide <ArrowRight size={16}/></Link>
      </section>
    </div>
  </div>;
}
