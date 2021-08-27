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
function generateCharts() {

    // Calculate options premiums + greeks
    OptionBSM.calculate();
    $("#call").html( dRound( OptionBSM.callPrice, 2 ) );
    $("#put").html( dRound( OptionBSM.putPrice, 2 ) );
    
    // Refresh bar charts
    var chartData = [];
    chartData.push({
        category: "Call",
        intrinsic: dRound( OptionBSM.callInt, 2 ),
        extrinsic: dRound( OptionBSM.callExt, 2 )
    });
    chartData.push({
        category: "Put",
        intrinsic: dRound( OptionBSM.putInt, 2 ),
        extrinsic: dRound( OptionBSM.putExt, 2 )
    });    
    
    barChart.dataProvider = chartData;
    barChart.validateData();
 
    // Refresh gauge charts with Option greeks
    if( $("#radio-call").is(":checked"))
        gaugeDelta.arrows[0].setValue( Math.abs( OptionBSM.callDelta )*100 );
    else
        gaugeDelta.arrows[0].setValue( Math.abs( OptionBSM.putDelta )*100 );

    if( $("#radio-call").is(":checked"))
        gaugeTheta.arrows[0].setValue( Math.abs( OptionBSM.callTheta )*100 );
    else
        gaugeTheta.arrows[0].setValue( Math.abs( OptionBSM.putTheta )*100 );
        
    gaugeGamma.arrows[0].setValue( Math.abs( OptionBSM.gamma )*100 );
    gaugeVega.arrows[0].setValue( Math.abs( OptionBSM.vega )*100 );
}

$(document).ready( function () {
    
    var time_dte, rate_pct, volatility_pct;
    
    initBarChart();
    initGaugeCharts();
    generateCharts();
    
    // Keyboard input handlers
    $("#stock").on( "keypress", function( event ) {
        if( event.which == 13 ) {
            OptionBSM.stock = $(this).val();
            $( "#stock" ).val( OptionBSM.stock );
            $( "#slider-stock").slider( "value", OptionBSM.stock );
            generateCharts();
        }
    });
    $("#dte").on( "keypress", function( event ) {
        if( event.which == 13 ) {
            time_dte = $(this).val();
            OptionBSM.time = time_dte/365;
            $( "#dte" ).val( time_dte );
            $( "#slider-dte").slider( "value", time_dte );
            generateCharts();
        }
    });
    $("#vol").on( "keypress", function( event ) {
        if( event.which == 13 ) {
            vol_pct = $(this).val();
            OptionBSM.vol = vol_pct/100;
            $( "#vol" ).val( vol_pct );
            $( "#slider-vol").slider( "value", vol_pct );
            generateCharts();
        }
    });

    // Slider input handlers
    $( "#slider-stock" ).slider({
        orientation: "vertical",
        range: "min",
        value: OptionBSM.stock,
        min: 50,
        max: 150,
        animate: true,
        slide: function( event, ui ) {
            OptionBSM.stock = ui.value;
            $( "#stock" ).val( OptionBSM.stock );
            generateCharts();
        }   
    });
   $( "#slider-dte" ).slider({
        orientation: "vertical",
        range: "min",
        value: OptionBSM.time*365,
        min: 1,
        max: 365,
        animate: true,
        slide: function( event, ui ) {
            time_pct = ui.value;
            $( "#dte" ).val( time_pct );
            OptionBSM.time = time_pct/365;
            generateCharts();
        }
    });
    $( "#slider-vol" ).slider({
        orientation: "vertical",
        range: "min",
        value: OptionBSM.vol*100,
        min: 0,
        max: 100,
        animate: true,
        slide: function( event, ui ) {
            vol_pct = ui.value;
            $( "#vol" ).val( vol_pct );
            OptionBSM.vol = vol_pct/100;
            generateCharts();
        }
    });

    $( "#stock" ).val($( "#slider-stock" ).slider( "value" ) );
    $( "#dte" ).val($( "#slider-dte" ).slider( "value" ) );
    $( "#vol" ).val($( "#slider-vol" ).slider( "value" ) );
    
    // Radio button input handlers
    $( "#radio" ).buttonset();
    $( "#radio" ).on( "click", function() {
        generateCharts();
    });
});

