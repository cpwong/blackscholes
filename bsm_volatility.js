$(document).ready(function() {
    // Set form input values to OptionBSM object defaults
    $( '#dte' )[0].value = dRound( OptionBSM.time*365, 0 );
    $( '#strike' )[0].value = dRound( OptionBSM.strike, 0);
    $( '#stock' )[0].value = dRound( OptionBSM.stock, 0);
    $( '#interest' )[0].value = dRound( OptionBSM.rate*100, 2); 
	// Build UI
    $( '.box-1 input, #premium' ).spinner({
		min: 0
	});
	$( '#interest, #premium').spinner({
		step: 0.01
	});
	$( '#stock').spinner({
		step: 0.01,
		numberFormat: 'n'
	});
    $( '#buttonset-putcall' ).buttonset();
	$( '#button-calculate' ).button();
	$( '#button-calculate' ).on( 'click', function() {
		OptionBSM.time = $( '#dte' )[0].value/365;
		OptionBSM.strike = $('#strike' )[0].value;
		OptionBSM.stock = $('#stock' )[0].value;
		OptionBSM.rate = $( '#interest' )[0].value/100;
		var iv;
		var prem = +$( '#premium' )[0].value;
		if( $( '#button-call' ).is( ':checked' )) {
			iv = calculateIV( 'call', prem );
		} else {
			iv = calculateIV( 'put', prem );
		}
		$( '#volatility' )[0].value	= dRound( iv*100, 1 ) + ' %';
	});
});

