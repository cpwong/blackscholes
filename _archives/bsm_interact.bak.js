/*
var gaugeDelta = AmCharts.makeChart( "chart-gauge", {
});

var barChart = AmCharts.makeChart( "chart-bar", {    
    "type": "serial",
    "theme": "none",
    "categoryField": "category",
    "marginRight": 0,
    "marginTop": 0,
    "autoMarginOffset": 0,
    "categoryExis": [{
        "labelRotation": 90,
        "dashLength": 5,
        "gridPosition": "start"
    }],
    "valueAxes": [{
        "title": "Option Premium ($)",
        "dashLength": 5,
        "minimum": 1,
        "maximum": 50
    }],
    "graphs": [{
        "valueField": "value",
        "colorField": "color",
        "balloonText": "[[category]]: [[value]]",
        "type": "column",
        "lineAlpha": 0,
        "fillAlphas": 1
    }],
    "dataProvider": []
});
*/
var barChart;   
function initBarChart() {  
    // SERIAL CHART
    barChart = new AmCharts.AmSerialChart();
    barChart.pathToImages = "http://cdn.amcharts.com/lib/3/images/";
    barChart.categoryField = "category";
    //barChart.marginRight = 0;
    //barChart.marginTop = 0;
    //barChart.autoMarginOffset = 0;
    // the following two lines makes chart 3D
    //barChart.depth3D = 20;
    //barChart.angle = 30;
    //barChart.startDuration = 1;
    
    // AXES
    // X-Axis (category)
    var categoryAxis = barChart.categoryAxis;
    //categoryAxis.labelRotation = 90;
    categoryAxis.dashLength = 5;
    categoryAxis.gridPosition = "start";

    // Y-Axis (value)
    var valueAxis = new AmCharts.ValueAxis();
    valueAxis.title = "Option Premium ($)";
    valueAxis.dashLength = 5;
    valueAxis.minimum = 1;
    valueAxis.maximum = 50;
    valueAxis.stackType = "regular";
    barChart.addValueAxis(valueAxis);

    // GRAPH            
    var graph1 = new AmCharts.AmGraph();
    graph1.valueField = "intrinsic";
    graph1.fillColors = "#2929FF";
    graph1.lineColor = "#2929FF";
    graph1.balloonText = "Intrinsic: $[[value]]";
    graph1.type = "column";
    graph1.lineAlpha = 0.5;
    graph1.fillAlphas = 1;
    graph1.title = "Intrinsic";
    barChart.addGraph(graph1);

    var graph2 = new AmCharts.AmGraph();
    graph2.valueField = "extrinsic";
    graph2.fillColors = "#FF9900";
    graph2.lineColor = "#FF9900";
    graph2.balloonText = "Extrinsic: $[[value]]";
    graph2.type = "column";
    graph2.lineAlpha = 0.5;
    graph2.fillAlphas = 1;
    graph2.title = "Extrinsic";
    barChart.addGraph(graph2);
    
    // LEGEND
    var legend = new AmCharts.AmLegend();
    legend.position = "bottom";
    legend.useGraphSettings = true;
    legend.horizontalGap = 10;
    barChart.addLegend(legend);
    
    // WRITE
    barChart.write("chart-bar");
    //barChart.validateData("chart-bar");
    //chart.invalidateSize(); 
};

var gaugeDelta, gaugeGamma, gaugeVega, gaugeTheta;
function initGauge() {
    var gauge = new AmCharts.AmAngularGauge();
    gauge.pathToImages = "http://cdn.amcharts.com/lib/3/images/";
    gauge.categoryField = "category";
    gauge.startDuration = 1;
    
    var axis = new AmCharts.GaugeAxis();
    axis.startValue = 0;
    axis.endValue = 100;
    axis.valueInterval = 50;
    gauge.addAxis( axis );
    
    arrow = new AmCharts.GaugeArrow();
    gauge.addArrow( arrow );
    
    return gauge;
}
function initGaugeCharts() {
    gaugeDelta = initGauge( gaugeDelta );
    gaugeDelta.addTitle("Delta");
    gaugeDelta.write("gauge-delta");
    gaugeGamma = initGauge( gaugeGamma );
    gaugeGamma.addTitle("Gamma");
    gaugeGamma.write("gauge-gamma");
    gaugeVega = initGauge( gaugeVega );
    gaugeVega.addTitle("Vega");
    gaugeVega.write("gauge-vega");
    gaugeTheta = initGauge( gaugeTheta );
    gaugeTheta.addTitle("Theta");
    gaugeTheta.write("gauge-theta");
}


// BSM parameters
var bsmStock_0 = 100, bsmStrike_0 = 100, bsmDte_0 = 200, bsmInt_0 = 0.25, bsmVol_0 = 50;
var bsmStock, bsmStrike, bsmDte, bsmInt, bsmVol;
var bsmDelta, bsmGamma, bsmVega, bsmTheta;
var callInt, callExt, putInt, putExt;
var S = bsmStock_0;
var X = bsmStrike_0;
var T = bsmDte_0/365;
var r = bsmInt_0/100;
var v = bsmVol_0/100;

function generateCharts() {
    // Calculate options premiums + greeks
    var c = dRound( callPremium( S, X, T, r, v ), 2 );
    var p = dRound( putPremium( S, X, T, r, v ), 2 );
    $("#call").html( c );
    $("#put").html( p );
    callInt = dRound( Math.max( S-X, 0 ), 2 );
    callExt = c-callInt;
    putInt = dRound( Math.max( X-S, 0 ), 2);
    putExt = p-putInt;
    //console.log( "Calls:" + c + " " + callInt + " " + callExt + ", Puts:" + p + " " + putInt + " " + putExt );

    // Refresh bar charts
    var chartData = [];
    chartData.push({
        category: "Call",
        intrinsic: callInt,
        extrinsic: callExt
    });
    chartData.push({
        category: "Put",
        intrinsic: putInt,
        extrinsic: putExt
        //value: $("#put").val()
    });    
    
    //console.log( chartData );
    barChart.dataProvider = chartData;
    barChart.validateData();
    
    // Refresh gauge charts      
    if( $("#radio-call").is(":checked"))
        bsmDelta = Math.abs( callDelta( S, X, T, r, v )*100 );
    else
        bsmDelta = Math.abs( putDelta( S, X, T, r, v )*100 );
    gaugeDelta.arrows[0].setValue( bsmDelta );

    bsmGamma = Math.abs( gamma( S, X, T, r, v )*100 );
    gaugeGamma.arrows[0].setValue( bsmGamma );

    bsmVega = Math.abs( vega( S, X, T, r, v )*100 );
    gaugeVega.arrows[0].setValue( bsmVega );

    if( $("#radio-call").is(":checked"))
        bsmTheta = Math.abs( callTheta( S, X, T, r, v )*100 );
    else
        bsmTheta = Math.abs( putTheta( S, X, T, r, v )*100 );
    gaugeTheta.arrows[0].setValue( bsmTheta );
}

$(document).ready( function () {
    
    initBarChart();
    initGaugeCharts();
    generateCharts();
    $("#stock").on('keypress', function( event ) {
        if( event.which == 13 ) {
            console.log( event );
            console.log( $(this).val() );
            bsmStock = $(this).val();
            S = bsmStock;
            $( "#stock" ).val( bsmStock );
            $( "#slider-stock").slider( "value", bsmStock );
            generateCharts();
        }
    })
    $("#dte").on('keypress', function( event ) {
        if( event.which == 13 ) {
            console.log( event );
            console.log( $(this).val() );
            bsmDte = $(this).val();
            T = bsmStock/365;
            $( "#dte" ).val( bsmDte );
            $( "#slider-dte").slider( "value", bsmDte );
            generateCharts();
        }
    })
    $("#vol").on('keypress', function( event ) {
        if( event.which == 13 ) {
            console.log( event );
            console.log( $(this).val() );
            bsmVol = $(this).val();
            v = bsmVol/100;
            $( "#vol" ).val( bsmVol );
            $( "#slider-vol").slider( "value", bsmVol );
            generateCharts();
        }
    })

    
    $( "#slider-stock" ).slider({
        orientation: "vertical",
        range: "min",
        value: bsmStock_0,
        min: 50,
        max: 150,
        animate: true,
        slide: function( event, ui ) {
            bsmStock = ui.value;
            S = bsmStock;
            $( "#stock" ).val( bsmStock );
            generateCharts();
        }
    
    });
   $( "#slider-dte" ).slider({
        orientation: "vertical",
        range: "min",
        value: bsmDte_0,
        min: 1,
        max: 365,
        animate: true,
        slide: function( event, ui ) {
            bsmDte = ui.value;
            T = bsmDte/365;
            $( "#dte" ).val( bsmDte );
            generateCharts();
        }
    });
    $( "#slider-vol" ).slider({
        orientation: "vertical",
        range: "min",
        value: bsmVol_0,
        min: 0,
        max: 100,
        animate: true,
        slide: function( event, ui ) {
            bsmVol = ui.value;
            v = bsmVol/100;
            $( "#vol" ).val( bsmVol );
            generateCharts();
        }
    });

    $( "#stock" ).val($( "#slider-stock" ).slider( "value" ) );
    $( "#dte" ).val($( "#slider-dte" ).slider( "value" ) );
    $( "#vol" ).val($( "#slider-vol" ).slider( "value" ) );
    
    $( "#radio" ).buttonset();
    
});

