
var chart, chartDate, chartIndex, chartCursor, chartDay = 0, chartData =[];
var firstDate = new Date( 2014, 0, 1 );
var entryDate = 0, expDate_1, expDate_2, expDate_3;

function diffDays( start, end )
{
	var ndays;
	var tv1 = start.valueOf(); // msec since 1970
	var tv2 = end.valueOf();

	if( tv1 > tv2 ) { // if start is later than end, return 0;
		return 0;
	}
	ndays = (tv2 - tv1) / 1000 / 86400;
	ndays = Math.round(ndays - 0.5);
	return ndays;
}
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
	//dte = $( '#dte' )[0].value;
	//console.log( 'Time (DTE): ' + dte );
	var dte_1 = diffDays( chartDate, expDate_1 );
	var dte_2 = diffDays( chartDate, expDate_2 );
	var dte_3 = diffDays( chartDate, expDate_3 );
	OptionBSM.time = dte_1 / 365;
	createTable( $('#month1').DataTable() );
	OptionBSM.time = dte_2 / 365;
	createTable( $('#month2').DataTable() );
	OptionBSM.time = dte_3 / 365;
	createTable( $('#month3').DataTable() );
	$('h2#dte1').html( 'Expiry: ' + $.datepicker.formatDate( 'd-M', expDate_1 ) + ' (DTE = ' + dte_1 + ')');
	$('h2#dte2').html( 'Expiry: ' + $.datepicker.formatDate( 'd-M', expDate_2 ) + ' (DTE = ' + dte_2 + ')');
	$('h2#dte3').html( 'Expiry: ' + $.datepicker.formatDate( 'd-M', expDate_3 ) + ' (DTE = ' + dte_3 + ')');
	OptionBSM.time = tempTime; // Reload time
}
function updateChartData()
{
	var open, high, low, close;
	var dte;
	var newDate;   
	console.log( 'Start updateChartData()...' );
	$.getJSON( 'https://spreadsheets.google.com/feeds/list/0AhBbftfqyU-wdEdSOGtOWl9JeS1UakFmbVVmc2NLU1E/od6/public/values?alt=json-in-script&callback=?',
	//$.getJSON( 'https://spreadsheets.google.com/feeds/list/0AhBbftfqyU-wdHZ0RTNoZUdPVkVoaVljWjE3em1Oc1E/od6/public/values?alt=json-in-script&callback=?',
		function( data ) {
			console.log( 'Start getJSON() in updateChartData()...');			
			chartIndex = parseInt(data.feed.entry[0].gsx$index.$t);
			// console.log( data );
			chartDate = $.datepicker.parseDate( 'dd-M-yy', data.feed.entry[0].gsx$date.$t );
			console.log( chartDate );
			if( entryDate === 0 ) {
				entryDate = new Date( chartDate );
				dte = parseInt( data.feed.entry[0].gsx$dte.$t );
				expDate_1 = new Date( XDate( entryDate ).addDays( dte ));
				expDate_2 = new Date( XDate( entryDate ).addDays( dte*2 ));
				expDate_3 = new Date( XDate( entryDate ).addDays( dte*3 ));
			}
			open = parseFloat(data.feed.entry[0].gsx$open.$t);
			high = parseFloat(data.feed.entry[0].gsx$high.$t);
			low = parseFloat(data.feed.entry[0].gsx$low.$t);
			close = parseFloat(data.feed.entry[0].gsx$close.$t);
			OptionBSM.stock = close;
			OptionBSM.rate = parseFloat(data.feed.entry[0].gsx$interest.$t)/100;
			OptionBSM.vol = parseFloat(data.feed.entry[0].gsx$volatility.$t)/100;
			console.log( 'Index: ' + chartIndex + ' Date: ' + chartDate + ' Open: ' + open + ' High: ' + high + ' Low: ' + low + ' Close: ' + close + ' Interest: ' + OptionBSM.rate + ' Vol: ' + OptionBSM.vol + ' Dte: ' + dte + ' EntryDate: ' + entryDate );
			updateTables();
			setForm();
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
			console.log( '...End getJSON() in updateChartData()');
		}  
	);
	console.log( 'End updateChartData()...' );
}
// Load stock data from Google doc
function loadChartData() {
	var newDate, open, high, low, close;
	console.log( 'Start loadChartData()...'  );	
	$.getJSON( 'https://spreadsheets.google.com/feeds/list/0AhBbftfqyU-wdEdSOGtOWl9JeS1UakFmbVVmc2NLU1E/od7/public/values?alt=json-in-script&callback=?',
	//$.getJSON( 'https://spreadsheets.google.com/feeds/list/0AhBbftfqyU-wdEdSOGtOWl9JeS1UakFmbVVmc2NLU1E/od7/public/values?alt=json-in-script&callback=?',
		function( data ) {
			console.log( 'Start JSON on loadChartData()...'  );	
			for( chartDay = 0; chartDay <= 200; chartDay++ ) {
				// console.log( chartDay );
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
			updateChartData();
			chart.write('chartdiv');
			chart.validateData();
			console.log( '...End JSON on loadChartData()' );
		}
	)
	console.log( '...End loadChartData()' );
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
// Calculate margin
function calcMargin() {
	var m1 = +$( '#p1-prem' ).val() * $( '#p1-qty' ).val();
	var m2 = +$( '#p2-prem' ).val() * $( '#p2-qty' ).val();
	var d1 = $( '#p1-dir' ).val();
	var d2 = $( '#p2-dir' ).val();
	var s1 = +$( '#p1-strike' ).val() * $( '#p1-qty' ).val();
	var s2 = +$( '#p2-strike' ).val() * $( '#p2-qty' ).val();
	var total_margin = 0;
	if(( d1 === 'long' ) && ( d2 === 'long' )) {
		total_margin = m1 + m2;
	} 
	if(( d1 === 'long' ) && ( d2 === 'short' )) {
		total_margin = (s1 - s2) - (m2 - m1);
	}
	if(( d1 === 'short' ) && ( d2 === 'long' )) {
		total_margin = (s2 - s1) - (m1 - m2);
	} 
	if(( d1 === 'short' ) && ( d2 === 'short' )) {
		total_margin = 0;
	} 
	if(( total_margin < 0 ) || ( Math.abs(total_margin) > 10000 )) {
		total_margin = 0;
	}
	$( '.box-margin' ).html( 'Margin = ' + -dRound( total_margin, 2 ));	
}
// Reload all strike price guides
function updateStrikes() {
	chart.valueAxes[0].guides = [];
	for( var i=1; i <= 2; i++ ) {
		addHorizontalGuide( '#p' + i );
	}
	chart.validateNow();
}
// Create horizontal guides for Strike Price
function addHorizontalGuide( pid ) {
	var guide = new AmCharts.Guide;
	var strike = parseFloat( $( pid + '-strike' ).val());
	var dir = $( pid + '-dir' ).val();
	var type = $( pid + '-type' ).val();
	var pnl = $( '#q' + pid[2] + '-pnl' ).val();
	guide.value = strike;
	if( dir === 'long' ) {
		guide.lineColor = '#009900'; } // green
	else {
		guide.lineColor = '#990000'; } // red
	guide.lineAlpha = 1;
	guide.lineThickness = 2;
	guide.inside = true;
	guide.label = pid.toUpperCase() + ' ' + dir + ' ' + strike + ' ' + type;
	chart.valueAxes[0].addGuide( guide ); 
}
// Create chart
function createChart() {
	console.log( 'Start createChart()...' );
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
	console.log( 'End createChart()...' );
}
// Show parameters window
function setForm() {
	$( '#date' )[0].value = XDate( chartDate ).toString( "d-MMM yy" );
	$( '#stock' )[0].value = dRound( OptionBSM.stock, 2);
	$( '#volatility' )[0].value = dRound( OptionBSM.vol*100, 0);
	$( '#interest' )[0].value = dRound( OptionBSM.rate*100, 2); 
}
$(document).ready(function() {
	// Init table
	initTable('#month1'); 
	initTable('#month2'); 
	initTable('#month3');
	// Init chart
	createChart();
	// Load chart + table data
	loadChartData();
	// Build the UI
	$( '#tabs' ).tabs();
	$( 'button' ).button();	
	// Handlers
	$( '.update-external' ).click( function() {
		updateChartData();
	});
	$( '.toggle-table' ).click( function() {
		$( '#tabs, .hide').toggle();
	});
	$( '.box-portfolio' ).on( 'change', function() {
		calcMargin();
	});
	$( '.box-portfolio' ).on( 'change', function() {
		updateStrikes();
	});
});


