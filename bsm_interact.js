import { optionBSM } from './blackscholes.js';
// import * as am4core from './node_modules/@amcharts/amcharts4/core';
// import * as am4charts from './node_modules/@amcharts/amcharts4/charts';

am4core.useTheme(am4themes_animated);
am4core.addLicense('ch-custom-attribution');

let barChart = am4core.create('chartdiv', am4charts.XYChart);
let gaugeDelta, gaugeGamma, gaugeVega, gaugeTheta;

// Init Bar Chart - option premiums
barChart.data = [
  {
    type: 'Call',
    int: 0,
    ext: 0,
  },
  {
    type: 'Put',
    int: 0,
    ext: 0,
  },
];
// Create X-Axis
let xAxis = barChart.xAxes.push(new am4charts.CategoryAxis());
xAxis.dataFields.category = 'type';
xAxis.renderer.grid.template.location = 0;
// Create Y-axis
let yAxis = barChart.yAxes.push(new am4charts.ValueAxis());
yAxis.renderer.inside = false;
yAxis.renderer.labels.template.disabled = false;
yAxis.min = 0;
yAxis.max = 25;
// Modify color set, before creating series
barChart.colors.list = [am4core.color('#ffcc66'), am4core.color('#80bfff')];
// Create series
function createSeries(field, name) {
  let series = barChart.series.push(new am4charts.ColumnSeries());
  series.name = name;
  series.dataFields.valueY = field;
  series.dataFields.categoryX = 'type';
  series.sequencedInterpolation = true;
  series.stacked = true;
  series.columns.template.tooltipText =
    '[bold]{name}[/]\n{categoryX}: ${valueY}';
  series.columns.template.tooltipX = am4core.percent(100);
  series.columns.template.tooltipY = am4core.percent(0);
  series.tooltip.pointerOrientation = 'left';
}
createSeries('ext', 'Extrinsic');
createSeries('int', 'Intrinsic');
barChart.legend = new am4charts.Legend();

// Init Gauge Charts - greeks
function createGauge(chart, id, title) {
  chart = am4core.create(id, am4charts.GaugeChart);
  chart.innerRadius = '70%';
  chart.radius = '100%';
  chart.startAngle = -225;
  chart.endAngle = 45;

  let axis = chart.xAxes.push(new am4charts.ValueAxis());
  axis.min = 0;
  axis.max = 100;
  axis.strictMinMax = true;
  axis.renderer.grid.template.disabled = true;
  axis.renderer.labels.template.disabled = true;

  let range1 = axis.axisRanges.push(new am4charts.ValueAxisDataItem());
  range1.value = 0;
  range1.endValue = 50;
  range1.axisFill.fill = '#619ADB';
  range1.axisFill.fillOpacity = 1;

  let range2 = axis.axisRanges.push(new am4charts.ValueAxisDataItem());
  range2.value = 50;
  range2.endValue = 100;
  range2.axisFill.fill = '#f9b885';
  range2.axisFill.fillOpacity = 1;
  axis.strictMinMax = true;
  axis.min = '0';
  axis.max = '100';

  let titleLabel = chart.createChild(am4core.Label);
  titleLabel.fontSize = 18;
  titleLabel.text = title;
  titleLabel.align = 'center';

  let valueLabel = chart.createChild(am4core.Label);
  valueLabel.fontSize = 28;
  valueLabel.isMeasured = false;
  valueLabel.x = '50%';
  valueLabel.y = '40%';
  valueLabel.horizontalCenter = 'middle';

  let hand = chart.hands.push(new am4charts.ClockHand());
  hand.value = 30;
  hand.startWidth = 5;
  hand.endWidth = 1;
  hand.pin.disabled = true;
  hand.innerRadius = '40%';
  hand.events.on('propertychanged', function (ev) {
    range1.endValue = ev.target.value;
    range2.value = ev.target.value;
    valueLabel.text = axis.positionToValue(hand.currentPosition).toFixed(1);
    //axis.invalidate();
  });

  return chart;
}
gaugeDelta = createGauge(gaugeDelta, 'gauge-delta', 'Delta');
gaugeGamma = createGauge(gaugeGamma, 'gauge-gamma', 'Gamma');
gaugeTheta = createGauge(gaugeTheta, 'gauge-theta', 'Theta');
gaugeVega = createGauge(gaugeVega, 'gauge-vega', 'Vega');

window.onload = () => {
  // Add event listeners
  let collection = document
    .getElementById('config-panel')
    .getElementsByTagName('INPUT');
  for (let el of collection) {
    el.addEventListener('change', () => updatePage(el.id));
  }
  let sliders = ['strike', 'stock', 'dte', 'volatility'];
  for (let el of sliders) {
    document
      .getElementById('slider_' + el)
      .addEventListener('input', () => updatePage('slider_' + el));
  }
  document
    .getElementById('radio-call')
    .addEventListener('change', () => updateGauges());
  document
    .getElementById('radio-put')
    .addEventListener('change', () => updateGauges());

  // Configure Inputs
  function setInput(id, min, max, step, value) {
    let el = document.getElementById(id);
    el.min = min;
    el.max = max;
    el.step = step;
    el.value = value;
  }
  setInput('slider_strike', 80, 120, 5, 100);
  setInput('strike', 80, 120, 5, 100);
  setInput('slider_stock', 80, 120, 1, 100);
  setInput('stock', 80, 120, 1, 100);
  setInput('slider_dte', 1, 180, 1, 90);
  setInput('dte', 1, 180, 1, 90);
  setInput('slider_volatility', 0, 100, 1, 20);
  setInput('volatility', 0, 100, 1, 20);

  updatePage();
  //updateCharts();
  //updateGauges();
};
function updateCharts() {
  barChart.data[0].int = optionBSM.callInt.toFixed(2);
  barChart.data[0].ext = optionBSM.callExt.toFixed(2);
  barChart.data[1].int = optionBSM.putInt.toFixed(2);
  barChart.data[1].ext = optionBSM.putExt.toFixed(2);
  barChart.invalidateRawData();
}

function updateGauges() {
  let isCall = false;
  if (document.getElementById('radio-call').checked) {
    isCall = true;
  }
  // gaugeDelta.hands.getIndex(0).value = isCall
  //   ? optionBSM.callDelta * 100
  //   : optionBSM.putDelta * -100;
  // gaugeTheta.hands.getIndex(0).value = isCall
  //   ? optionBSM.callTheta * -100
  //   : optionBSM.putTheta * -100;
  // gaugeGamma.hands.getIndex(0).value = optionBSM.gamma * 100;
  // gaugeVega.hands.getIndex(0).value = optionBSM.vega * 100;
  let anima1 = new am4core.Animation(
    gaugeDelta.hands.getIndex(0),
    {
      property: 'value',
      to: isCall ? optionBSM.callDelta * 100 : optionBSM.putDelta * -100,
    },
    1000,
    am4core.ease.cubicOut
  ).start();
  let anima2 = new am4core.Animation(
    gaugeTheta.hands.getIndex(0),
    {
      property: 'value',
      to: isCall ? optionBSM.callTheta * -100 : optionBSM.putTheta * -100,
    },
    1000,
    am4core.ease.cubicOut
  ).start();
  let anima3 = new am4core.Animation(
    gaugeGamma.hands.getIndex(0),
    {
      property: 'value',
      to: optionBSM.gamma * 100,
    },
    1000,
    am4core.ease.cubicOut
  ).start();
  let anima4 = new am4core.Animation(
    gaugeVega.hands.getIndex(0),
    {
      property: 'value',
      to: optionBSM.vega * 100,
    },
    1000,
    am4core.ease.cubicOut
  ).start();
}

function updatePage(el_id) {
  // Sync slider and range UI parameter inputs
  switch (el_id) {
    case 'slider_strike':
      document.getElementById('strike').value =
        document.getElementById(el_id).value;
      break;
    case 'slider_stock':
      document.getElementById('stock').value =
        document.getElementById(el_id).value;
      break;
    case 'slider_dte':
      document.getElementById('dte').value =
        document.getElementById(el_id).value;
      break;
    case 'slider_volatility':
      document.getElementById('volatility').value =
        document.getElementById(el_id).value;
      break;
    case 'strike':
      document.getElementById('slider_strike').value =
        document.getElementById(el_id).value;
      break;
    case 'stock':
      document.getElementById('slider_stock').value =
        document.getElementById(el_id).value;
      break;
    case 'dte':
      document.getElementById('slider_dte').value =
        document.getElementById(el_id).value;
      break;
    case 'volatility':
      document.getElementById('slider_volatility').value =
        document.getElementById(el_id).value;
      break;
  }
  // Read input parameters
  optionBSM.time = document.getElementById('dte').value / 365;
  optionBSM.strike = document.getElementById('strike').value;
  optionBSM.stock = document.getElementById('stock').value;
  optionBSM.vol = document.getElementById('volatility').value / 100;
  optionBSM.calculate();
  // Refresh option price table
  document.getElementById('call').innerHTML = optionBSM.callPrice.toFixed(2);
  document.getElementById('call-int').innerHTML = optionBSM.callInt.toFixed(2);
  document.getElementById('call-ext').innerHTML = optionBSM.callExt.toFixed(2);
  document.getElementById('put').innerHTML = optionBSM.putPrice.toFixed(2);
  document.getElementById('put-int').innerHTML = optionBSM.putInt.toFixed(2);
  document.getElementById('put-ext').innerHTML = optionBSM.putExt.toFixed(2);
  // Refresh charts and gauges
  updateCharts();
  updateGauges();
}
