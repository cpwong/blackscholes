import { optionBSM } from './blackscholes.js';

let barChart = AmCharts.makeChart('chart-bar', {
  type: 'serial',
  pathToImages: 'http://cdn.amcharts.com/lib/3/images/',
  categoryField: 'category',
  fontFamily: 'Segoe UI, Roboto, sans-serif',
  color: '#ffffff',
  categoryAxis: {
    color: 'Black',
    dashLength: 5,
    gridPosition: 'start',
  },
  valueAxes: [
    {
      title: 'Option Premium ($)',
      titleFontSize: 14,
      titleColor: 'Black',
      dashLength: 5,
      fontSize: 14,
      color: 'Black',
      minimum: 1,
      maximum: 20,
      stackType: 'regular',
    },
  ],
  graphs: [
    {
      type: 'column',
      title: 'Intrinsic',
      valueField: 'intrinsic',
      fillColors: '#2929FF',
      lineColor: '#2929FF',
      balloonText: 'Intrinsic: $[[value]]',
      balloonTextColor: 'Black',
      lineAlpha: 0.5,
      fillAlphas: 1,
    },
    {
      type: 'column',
      title: 'Extrinsic',
      valueField: 'extrinsic',
      fillColors: '#FF9900',
      lineColor: '#FF9900',
      balloonText: 'Extrinsic: $[[value]]',
      balloonTextColor: 'Black',
      lineAlpha: 0.5,
      fillAlphas: 1,
    },
  ],
});
let gaugeDelta, gaugeGamma, gaugeVega, gaugeTheta;
function initGauge(text) {
  let gauge = new AmCharts.AmAngularGauge();
  gauge.pathToImages = 'http://cdn.amcharts.com/lib/3/images/';
  gauge.categoryField = 'category';
  gauge.startDuration = 1;
  (gauge.fontFamily = 'Segoe UI, Roboto, sans-serif'),
    (gauge.creditsPosition = 'top-right'),
    (gauge.color = '#993300');
  gauge.faceColor = '#1B86B7';
  gauge.faceAlpha = 0.1;
  gauge.gaugeY = 85;
  let axis = new AmCharts.GaugeAxis();
  axis.startValue = 0;
  axis.endValue = 100;
  axis.valueInterval = 50;
  axis.bottomText = text;
  axis.bottomTextFontSize = 14;
  axis.bottomTextYOffset = 15;
  gauge.addAxis(axis);
  let arrow = new AmCharts.GaugeArrow();
  arrow.color = '#1B86B7';
  gauge.addArrow(arrow);
  return gauge;
}
function initGaugeCharts() {
  console.log('=> initGaugeCharts');
  gaugeDelta = initGauge('Delta');
  gaugeDelta.write('gauge-delta');
  gaugeGamma = initGauge('Gamma');
  gaugeGamma.write('gauge-gamma');
  gaugeVega = initGauge('Vega');
  gaugeVega.write('gauge-vega');
  gaugeTheta = initGauge('Theta');
  gaugeTheta.write('gauge-theta');
  console.log(gaugeDelta);
}
function generateCharts() {
  // Refresh bar charts
  let chartData = [];
  chartData.push({
    category: 'Call',
    intrinsic: optionBSM.callInt.toFixed(2),
    extrinsic: optionBSM.callExt.toFixed(2),
  });
  chartData.push({
    category: 'Put',
    intrinsic: optionBSM.putInt.toFixed(2),
    extrinsic: optionBSM.putExt.toFixed(2),
  });
  barChart.dataProvider = chartData;
  barChart.validateData();
  // Refresh gauge charts with Option greeks
  if (document.getElementById('radio-call').checked) {
    gaugeDelta.arrows[0].setValue(Math.abs(optionBSM.callDelta) * 100);
    gaugeTheta.arrows[0].setValue(Math.abs(optionBSM.callTheta) * 100);
  } else {
    gaugeDelta.arrows[0].setValue(Math.abs(optionBSM.putDelta) * 100);
    gaugeTheta.arrows[0].setValue(Math.abs(optionBSM.putTheta) * 100);
  }
  gaugeGamma.arrows[0].setValue(Math.abs(optionBSM.gamma) * 100);
  gaugeVega.arrows[0].setValue(Math.abs(optionBSM.vega) * 100);
}

window.onload = () => {
  let collection = document
    .getElementById('config-panel')
    .getElementsByTagName('INPUT');
  // console.log(collection);
  for (let el of collection) {
    el.addEventListener('change', () => updatePage(el.id));
  }

  let sliders = ['strike', 'stock', 'dte', 'volatility'];
  for (let el of sliders) {
    document
      .getElementById('slider_' + el)
      .addEventListener('input', () => updatePage('slider_' + el));
  }

  initGaugeCharts();
  updatePage();
};

function updatePage(el_id) {
  console.log('=> updatePage(' + el_id + ')');
  //console.log(document.getElementById(el_id));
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
  generateCharts();
  // Refresh option price table
  document.getElementById('call').innerHTML = optionBSM.callPrice.toFixed(2);
  document.getElementById('call-int').innerHTML = optionBSM.callInt.toFixed(2);
  document.getElementById('call-ext').innerHTML = optionBSM.callExt.toFixed(2);
  document.getElementById('put').innerHTML = optionBSM.putPrice.toFixed(2);
  document.getElementById('put-int').innerHTML = optionBSM.putInt.toFixed(2);
  document.getElementById('put-ext').innerHTML = optionBSM.putExt.toFixed(2);
}

// // Setup UI
// //$( '#strike' ).val($( '#slider-strike' ).slider( 'value' ) );
// $('#stock').val($('#slider-stock').slider('value'));
// $('#dte').val($('#slider-dte').slider('value'));
// $('#vol').val($('#slider-vol').slider('value'));

// $('#box-strike-buttons').buttonsetv();
// $('#buttons').buttonset();
// $('.input-data input').spinner({
//   min: 0,
// });
// $('#stock').spinner({
//   step: 0.01,
//   numberFormat: 'n',
// });
// // Button handlers (strike)
// $('#box-strike-buttons')
//   .find('input')
//   .on('click', function () {
//     updatePage();
//     generateCharts();
//   });
// // Button handlers (put/call)
// $('#buttons input').on('click', function () {
//   generateCharts();
// });
// // Input handlers
// $('#stock').on('change spinstop', function (event) {
//   optionBSM.stock = $(this).val();
//   $('#stock').val(optionBSM.stock);
//   $('#slider-stock').slider('value', optionBSM.stock);
//   generateCharts();
// });
// $('#dte').on('change spinstop', function (event) {
//   time_dte = $(this).val();
//   optionBSM.time = time_dte / 365;
//   $('#dte').val(time_dte);
//   $('#slider-dte').slider('value', time_dte);
//   generateCharts();
// });
// $('#vol').on('change spinstop', function (event) {
//   vol_pct = $(this).val();
//   optionBSM.vol = vol_pct / 100;
//   $('#vol').val(vol_pct);
//   $('#slider-vol').slider('value', vol_pct);
//   generateCharts();
// });
