/*
 * Registers the Chart.js pieces we use (keeps the bundle smaller than
 * registering everything) and holds shared chart styling.
 */
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

// Controllers are needed for mixed charts (e.g. MACD: bars + lines in one chart).
Chart.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, LineController, BarController, DoughnutController, Filler, Tooltip, Legend);

Chart.defaults.font.family = '"Segoe UI", "Source Sans 3", system-ui, -apple-system, Roboto, Arial, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = '#4d5562'; // secondary text ink, never a series colour

export const CHART_COLORS = {
  price: '#0b7a4b', // brand green for a single price series
  priceFill: 'rgba(11, 122, 75, 0.08)',
  volume: '#9aa3b0',
  grid: '#eef0f3',
  axis: '#c9ced6',
  // Categorical slots 1–4 (validated: CVD + normal-vision separation pass on light surface)
  series: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'],
  // Slots 1–7 for allocation charts (validated: CVD + normal-vision pass; low-contrast slots get a table)
  allocation: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6'],
  neutral: '#9aa3b0', // cash / other
  neutralLight: '#c9ced6',
};

/** Shared tooltip look: dark box, readable text. */
export const tooltipStyle = {
  backgroundColor: '#101a2b',
  titleColor: '#ffffff',
  bodyColor: '#e5ecf5',
  padding: 10,
  cornerRadius: 6,
  displayColors: true,
  boxPadding: 4,
};

/** Recessive grid and axes. */
export const axisStyle = {
  grid: { color: CHART_COLORS.grid, drawTicks: false },
  border: { color: CHART_COLORS.axis },
  ticks: { padding: 6 },
};
