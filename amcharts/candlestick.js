var day = 0;
var panel;
var chart = [];
var chartData = [];
var chartCursor;
var firstDate = new Date( 2013, 0, 1 );

// generate some random data, quite different range
function generateChartData() {

	var newDate = new Date(firstDate);
	newDate.setDate(newDate.getDate() + day);

	var open = (10 * Math.random()) + 100;
	var close =(10 * (Math.random() - Math.random())) + open;
	var high = Math.max(open, close) + (Math.random() * 5);
	var low = Math.min(open, close) - (Math.random() * 5);
	
	chartData.push({
		date: newDate,
		open: open,
		high: high,
		low: low,
		close: close
	});
}

// Load stock data from Google doc
function loadChartData() {
	$.getJSON( "https://spreadsheets.google.com/feeds/list/0AhBbftfqyU-wdEdSOGtOWl9JeS1UakFmbVVmc2NLU1E/od7/public/values?alt=json-in-script&callback=?",
		function( data ) {
			console.log( "Start JSON on loadChartData()..."  );	
			for( day=0; day < 200; day++ ) {
				bsmOpen = parseFloat(data.feed.entry[day].gsx$open.$t);
				bsmHigh = parseFloat(data.feed.entry[day].gsx$high.$t);
				bsmLow = parseFloat(data.feed.entry[day].gsx$low.$t);
				bsmClose = parseFloat(data.feed.entry[day].gsx$close.$t);
				var newDate = new Date(firstDate);
				newDate.setDate(newDate.getDate() + day);
				
				chartData.push( {
					date: newDate,
					open: bsmOpen,
					high: bsmHigh,
					low: bsmLow,
					close: bsmClose
				});
			}
			chart.validateData();
			console.log( "...End JSON on loadChartData()" );
		}
	)
}

// Update stock data with new day prices
/*function updateChartData() {

	//chart.dataProvider.shift();
	var newDate = new Date(firstDate);
	newDate.setDate( newDate.getDate() + day++);
	
	var dataObject = {
		date: newDate,
		open: bsmOpen,
		high: bsmHigh,
		low: bsmLow,
		close: close
	}
	chartData.push( dataObject );
	chart.validateData();
}
*/
// create chart
AmCharts.ready(function() {
    // generate some data first
    for( day=0; day < 500; day++ )
		generateChartData();
    
	//loadChartData();
	//Stock Chart
    //chart = new AmCharts.AmSerialChart();
	chart = new AmCharts.AmStockChart();
    chart.pathToImages = "http://www.amcharts.com/lib/3/images/";
	chart.marginTop = 0;
    chart.marginRight = 10;
    chart.autoMarginOffset = 5;
    chart.zoomOutButton = {
        backgroundColor: '#000000',
        backgroundAlpha: 0.15
    };

	// DATASETS
	//chart.dataProvider = chartData;
    //chart.categoryField = "date";
	//chart.dataDateFormat = "M/DD/YYYY";
    var dataSet = new AmCharts.DataSet();
	dataSet.dataProvider = chartData;
	dataSet.fieldMappings = [
		{ fromField: "open", toField: "open" },
		{ fromField: "high", toField: "high" },
		{ fromField: "low", toField: "low" },
		{ fromField: "close", toField: "close" }
	];
	dataSet.categoryField = "date";
	chart.dataSets = [dataSet];
	
    // X-AXIS (CATEGORY)
    //var categoryAxis = chart.categoryAxis;
    //categoryAxis.parseDates = true; // as our data is date-based, we set parseDates to true
    //categoryAxis.minPeriod = "DD"; // our data is daily, so we set minPeriod to DD
    //categoryAxis.dashLength = 1;
    //categoryAxis.gridAlpha = 0.15;
    //categoryAxis.axisColor = "#DADADA";
	var categoryAxesSettings = new AmCharts.CategoryAxesSettings();
	//categoryAxesSettings.parseDates = true;
    //categoryAxesSettings.minPeriod = "DD";
	categoryAxesSettings.maxSeries = 1000;
    categoryAxesSettings.dashLength = 1;
	categoryAxesSettings.gridAlpha = 0.15;
	categoryAxesSettings.axisColor = "#DADADA";
	console.log( chart.categoryAxesSettings = categoryAxesSettings );

    
    // Y-AXIS (VALUE)     
    //var valueAxis = new AmCharts.ValueAxis();
    //valueAxis.axisAlpha = 0.2;
    //valueAxis.dashLength = 1;
    //chart.addValueAxis(valueAxis);

	var valueAxesSettings = new AmCharts.ValueAxesSettings();
    valueAxesSettings.dashLength = 1;
	valueAxesSettings.axisAlpha = 0.2;
    console.log( chart.valueAxesSettings = valueAxesSettings );
	
    // GRAPH
    //var graph = new AmCharts.AmGraph();
	var graph = new AmCharts.StockGraph();
    graph.id = "g1";
	graph.balloonText = "Open:<b>[[open]]</b><br>Low:<b>[[low]]</b><br>High:<b>[[high]]</b><br>Close:<b>[[close]]</b><br>";
	graph.valueField = "close";
	graph.openField = "open";
    graph.highField = "high";
    graph.lowField = "low";
	graph.closeField = "close";
    graph.fillColors = "#ffffff";
    graph.negativeFillColors = "#db4c3c";
	graph.fillAlphas = 0.9;
    graph.lineColor = "#111111";
	graph.negativeLineColor = "#db4c3c";
	graph.lineAlpha = 1;
    graph.title = "Price:";
	graph.type = "candlestick";
	
	//chart.addGraph(graph);
	var stockPanel = new AmCharts.StockPanel();
	stockPanel.drawingIconsEnabled = true;
    stockPanel.iconSize = 50;
	console.log( stockPanel.addStockGraph( graph ) );
    chart.panels[0] = stockPanel;
    //chart.panels[0].graphs[0].fillColors = "#ffffff";
	
    // CURSOR
    //chartCursor = new AmCharts.ChartCursor();
    //chartCursor.cursorPosition = "mouse";
    //chart.addChartCursor(chartCursor);
    var chartCursorSettings = new AmCharts.ChartCursorSettings();
    chartCursorSettings.valueBalloonsEnabled = true;
    chartCursorSettings.cursorPosition = "mouse";
    chart.chartCursorSettings = chartCursorSettings;

    // SCROLLBAR
    // var chartScrollbar = new AmCharts.ChartScrollbar();
    // chartScrollbar.graph = "g1";
	// chartScrollbar.graphType = "line";
    // chartScrollbar.scrollbarHeight = 30;
    // chart.addChartScrollbar(chartScrollbar);
    var chartScrollbarSettings = new AmCharts.ChartScrollbarSettings();
    chartScrollbarSettings.graph = "g1";
    chartScrollbarSettings.graphType = "line";
    chartScrollbarSettings.scrollbarHeight = 30;
    chart.chartScrollbarSettings = chartScrollbarSettings;

    // PERIOD SELECTOR
    var periodSelector = new AmCharts.PeriodSelector();
    periodSelector.periods = [{
        period: "MM",
        count: 1,
        label: "1 month"
    }, {
        period: "MM",
        count: 3,
        label: "3 months"
    }, {
        period: "YYYY",
        count: 1,
        label: "1 year"
    }, {
        period: "MAX",
        label: "MAX"
    }];
    chart.periodSelector = periodSelector;
    
    // WRITE
    chart.write("chartdiv");
	chart.validateData();
    chart.panels[0].graphs[0].fillColors = "#ffffff";
    chart.panels[0].stockGraphs[0].fillColors = "#ffffff";
   	chart.validateData();

	
/*    
    // set up the chart to update every second
    setInterval(function () {
        // normally you would load new datapoints here,
        // but we will just generate some random values
        // and remove the value from the beginning so that
        // we get nice sliding graph feeling
        
        // remove datapoint from the beginning
        chart.dataProvider.shift();
        
        // add new one at the end
        day++;
        generateChartData();
/*
		var newDate = new Date(firstDate);
        newDate.setDate(newDate.getDate() + day);

        var open = Math.round(Math.sin(day/10) ) + 100;
        var close = Math.round(Math.sin(open/100) ) + open;
        var high = Math.round(Math.random() * 3 ) + open;
        var low = Math.round(Math.random() * 3) - close;
		
        chartData.push({
            date: newDate,
            open: open,
			high: high,
			low: low,
			close: close
		});			
/*	
        var visits = Math.round(Math.random() * 40) - 20;
        chart.dataProvider.push({
            date: newDate,
            visits: visits
        });

        chart.validateData();
    }, 2000);
*/	
});


