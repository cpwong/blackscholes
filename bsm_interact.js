var barChart = AmCharts.makeChart( 'chart-bar', {
    'type': 'serial',
    'pathToImages': 'amcharts/images/',
    'categoryField': 'category',
    'fontFamily': 'Trebuchet MS, sans-serif',
    'color': '#ffffff',
    'categoryAxis': {
        'color': 'Black',
        'dashLength': 5,
        'gridPosition': 'start'
    },
    'valueAxes': [{
        'title': 'Option Premium ($)',
        'titleFontSize': 14,
        'titleColor': 'Black',
        'dashLength': 5,
        'fontSize': 14,
        'color': 'Black',
        'minimum': 1,
        'maximum': 10,
        'stackType': 'regular'
    }],
    'graphs': [{
        'type': 'column',
        'title': 'Intrinsic',
        'valueField': 'intrinsic',
        'fillColors': '#2929FF',
        'lineColor': '#2929FF',
        'balloonText': 'Intrinsic: $[[value]]',
        'balloonTextColor': 'Black',
        'lineAlpha': 0.5,
        'fillAlphas': 1
    }, {
        'type': 'column',
        'title': 'Extrinsic',
        'valueField': 'extrinsic',
        'fillColors': '#FF9900',
        'lineColor': '#FF9900',
        'balloonText': 'Extrinsic: $[[value]]',
        'balloonTextColor': 'Black',
        'lineAlpha': 0.5,
        'fillAlphas': 1
    }]
/*
    'legend': {
        'position': 'bottom',
        'useGraphSettings': true,
        'horizontalGap': 10,
    }
*/        
});
var gaugeDelta, gaugeGamma, gaugeVega, gaugeTheta;
function initGauge( text ) {
    var gauge = new AmCharts.AmAngularGauge();
    gauge.pathToImages = 'http://cdn.amcharts.com/lib/3/images/';
    gauge.categoryField = 'category';
    gauge.startDuration = 1;
    gauge.fontFamily = 'Trebuchet MS, sans-serif';
    //gauge.creditsPosition = 'top-right',
    gauge.color = '#993300';
    gauge.faceColor = '#1B86B7';
    gauge.faceAlpha = 0.1;
    gauge.gaugeY = 85;
    var axis = new AmCharts.GaugeAxis();
    axis.startValue = 0;
    axis.endValue = 100;
    axis.valueInterval = 50;
    axis.bottomText = text;
    axis.bottomTextFontSize = 14;
    axis.bottomTextYOffset = 15;
    gauge.addAxis( axis );
    arrow = new AmCharts.GaugeArrow();
    arrow.color = '#1B86B7';
    gauge.addArrow( arrow );
    return gauge;
}
function initGaugeCharts() {
    gaugeDelta = initGauge( 'Delta' );
    gaugeDelta.write('gauge-delta');
    gaugeGamma = initGauge( 'Gamma' );
    gaugeGamma.write('gauge-gamma');
    gaugeVega = initGauge( 'Vega' );
    gaugeVega.write('gauge-vega');
    gaugeTheta = initGauge( 'Theta' );
    gaugeTheta.write('gauge-theta');
}
function generateCharts() {
    // Calculate options premiums + greeks
    OptionBSM.calculate();    
    // Refresh option price table
    $('#call').html( dRound( OptionBSM.callPrice, 2 ));
    $('#call-int').html( dRound( OptionBSM.callInt, 2 ));
    $('#call-ext').html( dRound( OptionBSM.callExt, 2 ));
    $('#put').html( dRound( OptionBSM.putPrice, 2 ));
    $('#put-int').html( dRound( OptionBSM.putInt, 2 ));
    $('#put-ext').html( dRound( OptionBSM.putExt, 2 ));
    // Refresh bar charts
    var chartData = [];
    chartData.push({
        category: 'Call',
        intrinsic: dRound( OptionBSM.callInt, 2 ),
        extrinsic: dRound( OptionBSM.callExt, 2 )
    });
    chartData.push({
        category: 'Put',
        intrinsic: dRound( OptionBSM.putInt, 2 ),
        extrinsic: dRound( OptionBSM.putExt, 2 )
    });       
    barChart.dataProvider = chartData;
    barChart.validateData();
    // Refresh gauge charts with Option greeks
    if( $('#button-call').is(':checked'))
        gaugeDelta.arrows[0].setValue( Math.abs( OptionBSM.callDelta )*100 );
    else
        gaugeDelta.arrows[0].setValue( Math.abs( OptionBSM.putDelta )*100 );

    if( $('#button-call').is(':checked'))
        gaugeTheta.arrows[0].setValue( Math.abs( OptionBSM.callTheta )*100 );
    else
        gaugeTheta.arrows[0].setValue( Math.abs( OptionBSM.putTheta )*100 );       
    gaugeGamma.arrows[0].setValue( Math.abs( OptionBSM.gamma )*100 );
    gaugeVega.arrows[0].setValue( Math.abs( OptionBSM.vega )*100 );
}

//ALIGN buttonset vertical
$.fn.buttonsetv = function () {
	$(':radio, :checkbox', this).wrap('<div style="margin: 1px"/>');
	$(this).buttonset();
	$('label:first', this).removeClass('ui-corner-left').addClass('ui-corner-top');
	$('label:last', this).removeClass('ui-corner-right').addClass('ui-corner-bottom');
	mw = 0; // max witdh
	$('label', this).each(function (index) {
		w = $(this).width();
		if (w > mw)
			mw = w;
	})
	$('label', this).each(function (index) {
		$(this).width(mw);
	})
};

$(document).ready( function () {
    var time_dte, rate_pct, volatility_pct;
    initGaugeCharts();
    generateCharts();
    
    // Setup sliders
    $( '#slider-stock' ).slider({
        orientation: 'vertical',
        range: 'min',
        value: OptionBSM.stock,
        min: 50,
        max: 150,
        step: 0.01,
        animate: true,
        slide: function( event, ui ) {
            OptionBSM.stock = ui.value;
            $( '#stock' ).val( OptionBSM.stock );
            generateCharts();
        }   
    });
   $( '#slider-dte' ).slider({
        orientation: 'vertical',
        range: 'min',
        value: OptionBSM.time*365,
        min: 1,
        max: 365,
        animate: true,
        slide: function( event, ui ) {
            time_pct = ui.value;
            $( '#dte' ).val( time_pct );
            OptionBSM.time = time_pct/365;
            generateCharts();
        }
    });
    $( '#slider-vol' ).slider({
        orientation: 'vertical',
        range: 'min',
        value: OptionBSM.vol*100,
        min: 0,
        max: 100,
        animate: true,
        slide: function( event, ui ) {
            vol_pct = ui.value;
            $( '#vol' ).val( vol_pct );
            OptionBSM.vol = vol_pct/100;
            generateCharts();
        }
    });
    // Setup UI
    //$( '#strike' ).val($( '#slider-strike' ).slider( 'value' ) );
    $( '#stock' ).val($( '#slider-stock' ).slider( 'value' ) );
    $( '#dte' ).val($( '#slider-dte' ).slider( 'value' ) );
    $( '#vol' ).val($( '#slider-vol' ).slider( 'value' ) );
    
    $( '#box-strike-buttons' ).buttonsetv();
    $( '#buttons' ).buttonset();
    $( '.input-data input' ).spinner({
        min: 0
	});
	$( '#stock').spinner({
		step: 0.01,
		numberFormat: 'n'
	});
    // Button handlers (strike)
    $( '#box-strike-buttons' ).find( 'input' ).on( 'click', function() {
        var btn_val = $( 'input:checked' ).val();
        console.log( btn_val );
        OptionBSM.strike = parseFloat( btn_val );
        $( '#strike' ).html( '$'+ OptionBSM.strike );
        generateCharts();        
    });
	// Button handlers (put/call)
	$( '#buttons input' ).on( 'click', function() {
		generateCharts();
	});
    // Keyboard input handlers
/*
    $('#strike').on( 'keypress', function( event ) {
        if( event.which == 13 ) {
            OptionBSM.strike = $(this).val();
            $( '#strike' ).val( OptionBSM.strike );
            $( '#slider-strike').slider( 'value', OptionBSM.strike );
            generateCharts();
        }
    });
*/
    // Input handlers
    $('#stock').on( 'change spinstop', function( event ) {
        OptionBSM.stock = $(this).val();
        $( '#stock' ).val( OptionBSM.stock );
        $( '#slider-stock').slider( 'value', OptionBSM.stock );
        generateCharts();
    });
    $('#dte').on( 'change spinstop', function( event ) {
        time_dte = $(this).val();
        OptionBSM.time = time_dte/365;
        $( '#dte' ).val( time_dte );
        $( '#slider-dte').slider( 'value', time_dte );
        generateCharts();
    });
    $('#vol').on( 'change spinstop', function( event ) {
        vol_pct = $(this).val();
        OptionBSM.vol = vol_pct/100;
        $( '#vol' ).val( vol_pct );
        $( '#slider-vol').slider( 'value', vol_pct );
        generateCharts();
    });

    // Slider input handlers
/*
    $( '#slider-strike' ).slider({
        orientation: 'vertical',
        range: 'min',
        value: OptionBSM.strike,
        min: 50,
        max: 150,
        step: 10,
        animate: true,
        slide: function( event, ui ) {
            OptionBSM.strike = ui.value;
            $( '#strike' ).val( OptionBSM.strike );
            generateCharts();
        }   
    });
*/    

});

