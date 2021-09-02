import { optionBSM, calculateIV } from './blackscholes.js';

window.onload = function initPage() {
  // const input = ['dte', 'strike', 'stock', 'interest'];
  // input.forEach((id) =>
  //   document.getElementById(id).addEventListener('change', updatePage)
  // );
  document
    .getElementById('button-calculate')
    .addEventListener('click', updatePage);
  updatePage();
};

function updatePage() {
  optionBSM.time = document.getElementById('dte').value / 365;
  optionBSM.strike = document.getElementById('strike').value;
  optionBSM.stock = document.getElementById('stock').value;
  optionBSM.rate = document.getElementById('interest').value / 100;

  let iv;
  let premium = document.getElementById('premium').value;
  console.log(optionBSM);
  if (document.getElementById('radio-call').checked) {
    iv = calculateIV('call', premium).toFixed(2);
    console.log('Calculate IV for CALL:', iv);
  } else {
    iv = calculateIV('put', premium).toFixed(2);
    console.log('Calculate IV for PUT:', iv);
  }
  document.getElementById('volatility').innerHTML = iv + ' %';
}
