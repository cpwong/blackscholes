// Load parameters from input form
function updateTable() {
    OptionBSM.time = $( '#dte' )[0].value/365;
    OptionBSM.strike = $('#strike' )[0].value;
    OptionBSM.stock = $('#stock' )[0].value;
    OptionBSM.rate = $( '#interest' )[0].value/100;
    OptionBSM.vol = $( '#volatility' )[0].value/100;
    OptionBSM.calculate();
    $( '#call-premium' ).text( '$' + dRound( OptionBSM.callPrice, 2));
    $( '#call-intrinsic' ).text( '$' + dRound( OptionBSM.callInt, 2));
    $( '#call-extrinsic' ).text( '$' + dRound( OptionBSM.callExt, 2));
    $( '#put-premium' ).text( '$' + dRound( OptionBSM.putPrice, 2 ));
    $( '#put-intrinsic' ).text( '$' + dRound( OptionBSM.putInt, 2 ));
    $( '#put-extrinsic' ).text( '$' + dRound( OptionBSM.callExt, 2 ));
    $( '#call-delta' ).text( dRound( OptionBSM.callDelta, 4 ));
    $( '#call-theta' ).text( dRound( OptionBSM.callTheta, 4 ));
    $( '#put-delta' ).text( dRound( OptionBSM.putDelta, 4 ));
    $( '#put-theta' ).text( dRound( OptionBSM.putTheta, 4 ));
    $( '.gamma' ).text( dRound( OptionBSM.gamma, 4 ));
    $( '.vega' ).text( dRound( OptionBSM.vega, 4 ));
}

$(document).ready(function() {
    // Set form input values to OptionBSM object defaults
    $( '#dte' )[0].value = dRound( OptionBSM.time*365, 0 );
    $( '#strike' )[0].value = dRound( OptionBSM.strike, 0);
    $( '#stock' )[0].value = dRound( OptionBSM.stock, 0);
    $( '#volatility' )[0].value = dRound( OptionBSM.vol*100, 2);
    $( '#interest' )[0].value = dRound( OptionBSM.rate*100, 2); 
	// Build UI
    $( 'input' ).spinner({
		min: 0
	});
	$( '#interest').spinner({
		step: 0.01
	});
	$( '#volatility').spinner({
		step: 0.1
	});
	$( '#stock').spinner({
		step: 0.01,
		numberFormat: 'n'
	});
	$( 'input' ).on( 'change spinstop', function() {
        updateTable();
	})
    updateTable();
});

