import { optionBSM } from './blackscholes.js';

window.onload = function initPage() {
  const input = ['dte', 'strike', 'stock', 'interest', 'volatility'];
  input.forEach((id) =>
    document.getElementById(id).addEventListener('change', updatePage)
  );
  updatePage();
};

function updatePage() {
  optionBSM.time = document.getElementById('dte').value / 365;
  optionBSM.strike = document.getElementById('strike').value;
  optionBSM.stock = document.getElementById('stock').value;
  optionBSM.rate = document.getElementById('interest').value / 100;
  optionBSM.vol = document.getElementById('volatility').value / 100;

  optionBSM.calculate();

  // Show Premiums
  document.getElementById('call-premium').innerHTML =
    '$ ' + optionBSM.callPrice.toFixed(2);
  document.getElementById('call-intrinsic').innerHTML =
    '$ ' + optionBSM.callInt.toFixed(2);
  document.getElementById('call-extrinsic').innerHTML =
    '$ ' + optionBSM.callExt.toFixed(2);
  document.getElementById('put-premium').innerHTML =
    '$ ' + optionBSM.putPrice.toFixed(2);
  document.getElementById('put-intrinsic').innerHTML =
    '$ ' + optionBSM.putInt.toFixed(2);
  document.getElementById('put-extrinsic').innerHTML =
    '$ ' + optionBSM.callExt.toFixed(2);

  // Show Greeks
  document.getElementById('call-delta').innerHTML =
    optionBSM.callDelta.toFixed(4);
  document.getElementById('call-theta').innerHTML =
    optionBSM.callTheta.toFixed(4);
  document.getElementById('put-delta').innerHTML =
    optionBSM.putDelta.toFixed(4);
  document.getElementById('put-theta').innerHTML =
    optionBSM.putTheta.toFixed(4);
  document.getElementById('gamma').innerHTML = optionBSM.gamma.toFixed(4);
  document.getElementById('vega').innerHTML = optionBSM.vega.toFixed(4);
}
