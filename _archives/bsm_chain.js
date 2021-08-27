
//var bsmIndex, bsmOpen, bsmHigh, bsmLow, bsmClose, bsmInterest, bsmVolatility;
//var bsmDTE = 30;
//var open, high, low, close, 
var chart, chartDate, chartIndex, chartCursor, chartDay = 0, chartData =[];
var firstDate = new Date( 2013, 0, 1 );

function createTable( table ) {
	var dataSet = [];
	var strikeDist = 1;
	var chainLen = 21;
	var ATM = mRound( OptionBSM.stock, strikeDist );
	OptionBSM.strike = ATM - Math.round(chainLen/2)*strikeDist;   
	for( var i = 0; i < chainLen; i++) {
		OptionBSM.strike = OptionBSM.strike + strikeDist;
		OptionBSM.calculate();
		dataSet[i] = [ 
			'$' + OptionBSM.callPrice.toFixed(2), 
			OptionBSM.callDelta.toFixed(4),
			OptionBSM.callTheta.toFixed(4),
			OptionBSM.strike, 
			'$' + OptionBSM.putPrice.toFixed(2),
			OptionBSM.putDelta.toFixed(4),
			OptionBSM.putTheta.toFixed(4),
			OptionBSM.gamma.toFixed(4),
			OptionBSM.vega.toFixed(4)
		];
	}
	table.clear();
	table.rows.add( dataSet );
	table.draw();
}
function updateTables() {
	var tempTime = OptionBSM.time; // Save time
	dte = $( '#dte' )[0].value;
	console.log( 'Time (DTE): ' + dte );
	OptionBSM.time = dte/365;
	createTable( $('#month1').DataTable() );
	OptionBSM.time = (dte + 30)/365;
	createTable( $('#month2').DataTable() );
	OptionBSM.time = (dte + 60)/365;
	createTable( $('#month3').DataTable() );
	$('h2#dte1').html( 'Front Month (DTE = ' + dte + ')');
	$('h2#dte2').html( 'Front Month + 1 Month (DTE = ' + (parseInt(dte)+30) + ')');
	$('h2#dte3').html( 'Front Month + 2 Months (DTE = ' + (parseInt(dte)+60) + ')');
	OptionBSM.time = tempTime; // Reload time
}
function updateExternal()
{
	var open, high, low, close;
	var dte;
	var newDate;   
	$.getJSON( 'https://spreadsheets.google.com/feeds/list/0AhBbftfqyU-wdHZ0RTNoZUdPVkVoaVljWjE3em1Oc1E/od6/public/values?alt=json-in-script&callback=?',
		function( data ) {
			console.log( 'Start getJSON() callback in updateExternal()...');			
			chartIndex = parseInt(data.feed.entry[0].gsx$index.$t);
			chartDate = data.feed.entry[0].gsx$date.$t;
			open = parseFloat(data.feed.entry[0].gsx$open.$t);
			high = parseFloat(data.feed.entry[0].gsx$high.$t);
			low = parseFloat(data.feed.entry[0].gsx$low.$t);
			close = parseFloat(data.feed.entry[0].gsx$close.$t);
			OptionBSM.stock = close;
			OptionBSM.rate = parseFloat(data.feed.entry[0].gsx$interest.$t)/100;
			OptionBSM.vol = parseFloat(data.feed.entry[0].gsx$volatility.$t)/100;
			console.log( 'Index: ' + chartIndex + ' Date: ' + chartDate + ' Open: ' + open + ' High: ' + high + ' Low: ' + low + ' Close: ' + close + ' Interest: ' + OptionBSM.rate + ' Vol: ' + OptionBSM.vol );
			updateTables();
			setForm();

/*
			dte = OptionBSM.time*365;
			console.log( 'Time (DTE): ' + dte );
			createTable( $('#month1').DataTable() );
			createTable( $('#month2').DataTable() );
			createTable( $('#month3').DataTable() );
			$('h2#dte1').html( 'Front Month (DTE = ' + dte + ')');
			$('h2#dte2').html( 'Front Month + 1 Month (DTE = ' + (parseInt(dte)+30) + ')');
			$('h2#dte3').html( 'Front Month + 2 Months (DTE = ' + (parseInt(dte)+60) + ')');
				
			// Update form data fields
			initForm();
*/            
			// DTE is a counter that starts from 30 and resets when 0
			if( --dte <= 1 )
				dte = 30;
			// Update stock chart
			newDate = new Date( chartDate );
			var dataObject = {
				date: newDate,
				open: open,
				high: high,
				low: low,
				close: close
			}
			chartData.push( dataObject );
			chart.allLabels[0].text = 'Last: $' + close;
			chart.validateData();
			var startDate = new Date( newDate );
			startDate.setDate(startDate.getDate() - 180)
			var endDate = new Date ( newDate );
			endDate.setDate(endDate.getDate() + 1)
			chart.zoomToDates( startDate, endDate );
			location.hash = '#endpage';
			console.log( '...End getJSON() callback in updateExternal()');
		}                             
	);
}
function initTable( tableID ) {	
	var dataSet = [];
	$( tableID ).dataTable( {
		'paging': false,
		'ordering': false,
		'info': false,
		'autoWidth': false,
		'data': dataSet,
		'columnDefs': [
			{ 'targets' : [0], 'title': 'Premium' },
			{ 'targets' : [1], 'title': 'Delta' },
			{ 'targets' : [2], 'title': 'Theta' },
			{ 'targets' : [3], 'title': 'Strike' },
			{ 'targets' : [4], 'title': 'Premium' },
			{ 'targets' : [5], 'title': 'Delta' },
			{ 'targets' : [6], 'title': 'Theta' },
			{ 'targets' : [7], 'title': 'Gamma' },
			{ 'targets' : [8], 'title': 'Vega' },
			{ 'targets' : [3], 'className': 'col-strike' },
			{ 'targets' : [4], 'className': 'right' },
			{ 'targets' : [0], 'className': 'right' }
		]
	});	
}
// Load stock data from Google doc
function loadChartData() {
	var newDate, open, high, low, close;
	$.getJSON( 'https://spreadsheets.google.com/feeds/list/0AhBbftfqyU-wdEdSOGtOWl9JeS1UakFmbVVmc2NLU1E/od7/public/values?alt=json-in-script&callback=?',
		function( data ) {
			console.log( 'Start JSON on loadChartData()...'  );	
			for( chartDay = 0; chartDay < 200; chartDay++ ) {
				open = parseFloat(data.feed.entry[chartDay].gsx$open.$t);
				high = parseFloat(data.feed.entry[chartDay].gsx$high.$t);
				low = parseFloat(data.feed.entry[chartDay].gsx$low.$t);
				close = parseFloat(data.feed.entry[chartDay].gsx$close.$t);
				newDate = new Date(firstDate);
				newDate.setDate(newDate.getDate() + chartDay);		
				chartData.push( {
					date: newDate,
					open: open,
					high: high,
					low: low,
					close: close
				});
			}
			chart.allLabels[0].text = 'Last: $' + close;
			chart.validateData();
			chart.zoomToIndexes( chartDay-90, chartDay-1 );
			console.log( '...End JSON on loadChartData()' );
		}
	)
}

// create chart
AmCharts.ready(function() {
	// SERIAL CHART    
	chart = new AmCharts.AmSerialChart();
	chart.pathToImages = 'http://www.amcharts.com/lib/3/images/';
	chart.marginTop = 10;
	chart.marginRight = 30; 
	chart.autoMarginOffset = 5;
	chart.zoomOutButton = {
		backgroundColor: '#000000',
		backgroundAlpha: 0.15
	};
	chart.dataProvider = chartData;
	chart.categoryField = 'date';
	chart.dataDateFormat = 'M/DD/YYYY';

	// AXES
	// category
	var categoryAxis = chart.categoryAxis;
	categoryAxis.parseDates = true; // as our data is date-based, we set parseDates to true
	categoryAxis.minPeriod = 'DD'; // our data is daily, so we set minPeriod to DD

	// value                
	var valueAxis = new AmCharts.ValueAxis();
	valueAxis.axisAlpha = 0.2;
	valueAxis.dashLength = 1;
	chart.addValueAxis(valueAxis);

	// GRAPH
	var graph = new AmCharts.AmGraph();
	graph.id = 'g1';
	graph.balloonText = 'Open:<b>[[open]]</b><br>Low:<b>[[low]]</b><br>High:<b>[[high]]</b><br>Close:<b>[[close]]</b><br>';
	graph.closeField = 'close';
	graph.fillColors = '#ffffff';
	graph.highField = 'high';
	graph.lineColor = '#111111';
	graph.lineAlpha = 1;
	graph.lowField = 'low';
	graph.fillAlphas = 0.9;
	graph.negativeFillColors = '#db4c3c';
	graph.negativeLineColor = '#db4c3c';
	graph.openField = 'open';
	graph.title = 'Price:';
	graph.type = 'candlestick';
	graph.valueField = 'close';	
	chart.addGraph(graph);
	
	// CURSOR
	chartCursor = new AmCharts.ChartCursor();
	chartCursor.cursorPosition = 'mouse';
	chartCursor.selectWithoutZooming = true;
	chart.addChartCursor(chartCursor);

	// SCROLLBAR
	var chartScrollbar = new AmCharts.ChartScrollbar();
	chartScrollbar.graph = 'g1';
	chartScrollbar.graphType = 'line';
	chartScrollbar.scrollbarHeight = 30;
	chart.addChartScrollbar(chartScrollbar);

	// EXPORT MENU
	chart.exportConfig = {
		menuTop: '80px',
		menuBottom: 'auto',
		menuRight: '30px',
		backgroundColor: '#ffffff',
		menuItemStyle: {
			backgroundColor: '#EFEFEF',
			rollOverBackgroundColor: '#DDDDDD'},
			menuItems: [{
				textAlign: 'center',
				icon: 'http://www.amcharts.com/lib/3/images/export.png',
				onclick:function(){},
					items: [{
					title: 'PNG',
					format: 'png'
				}, {
					title: 'JPG',
					format: 'jpg'
				}]
			}]
	};
	// LABELS
	chart.addLabel( '!250', 43, 'Last: ', 'left', 18, '#3366FF' );
	// BALLOONS
	chart.balloon.borderThickness = 1;
	chart.balloon.borderAlpha = 0.7;
	chart.balloon.cornerRadius = 5;
	chart.balloon.fillColor = '#ffff00';
	chart.balloon.fillAlpha = 0.65;
	chart.balloon.textAlign = 'right';
	// WRITE
	loadChartData();
	chart.write('chartdiv');
	chart.validateData();
});
// Save parameters to input form
function setForm() {
	$( '#dte' )[0].value = dRound( OptionBSM.time*365, 0 );
	$( '#stock' )[0].value = dRound( OptionBSM.stock, 2);
	$( '#volatility' )[0].value = dRound( OptionBSM.vol*100, 0);
	$( '#interest' )[0].value = dRound( OptionBSM.rate*100, 2); 
}
// Load parameters from input form
function getForm() {
	OptionBSM.time = $( '#dte' )[0].value/365;
	OptionBSM.stock = $('#stock' )[0].value;
	OptionBSM.rate = $( '#interest' )[0].value/100;
	OptionBSM.vol = $( '#volatility' )[0].value/100;
}
$(document).ready(function() {
	// Init form input table with OptionBSM defaults
	setForm();
	initTable('#month1'); 
	initTable('#month2'); 
	initTable('#month3');
	updateTables();
	// Build the UI
	$( '#tabs' ).tabs();
	$( 'button' ).button();	
	$( 'input' ).spinner({
		min: 0,
	});
	$( '#interest').spinner({
		step: 0.01
	});
	$( '#stock').spinner({
		step: 0.01,
		numberFormat: 'n'
	});
	// Button handlers
	$( '.update-form' ).click( function() {
		getForm();
		updateTables();
	})
	$( '.update-external' ).click( function() {
		updateExternal();
	})
	$( '.toggle-table' ).click( function() {
		$( '#tabs, .hide').toggle();
	})
	$( 'input' ).on( 'change spinstop', function() {
		getForm();
		updateTables();
	})
});


