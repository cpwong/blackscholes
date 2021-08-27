// Global variables
var chartData = [];
var flag_chart = false; // Set to true when chart is ready
var chart = AmCharts.makeChart( 'chartdiv', {
	type: 'serial',
	pathToImages: 'http://www.amcharts.com/lib/3/images/',
	marginTop: 10,
	marginRight: 30,
	autoMarginOffset: 5,
	categoryField: 'date',
	dataDateFormat: 'DD MMM-YY',
	categoryAxis: {
		parseDates: true,	// as our data is date-based, we set parseDates to true
		minPeriod: 'DD',	// our data is daily, so we set minPeriod to DD
		guides: [{ 			// Entry/Exit date vertical guide range
			fillAlpha: 0.3, 
			fillColor: '#ffa500' 
		}, { 				// Expiry date vertical guide p1
			lineAlpha: 1,  
			lineColor: '#3333cc',
			lineThickness: 2,
			dashLength: 10,
			inside: true,
			labelRotation: 90 
		}, { 				// Expiry date vertical guide p2
			lineAlpha: 1,  
			lineColor: '#3333cc',
			lineThickness: 2,
			dashLength: 10,
			inside: true,
			labelRotation: 90 
		}, { 				// Expiry date vertical guide p3
			lineAlpha: 1,  
			lineColor: '#3333cc',
			lineThickness: 2,
			dashLength: 10,
			inside: true,
			labelRotation: 90 
		}, { 				// Expiry date vertical guide p4
			lineAlpha: 1,  
			lineColor: '#3333cc',
			lineThickness: 2,
			dashLength: 10,
			inside: true,
			labelRotation: 90 
		}]
	},
	valueAxes: [{
		axisAlpha: 0.3,
		dashLength: 1 
	}],
	graphs: [{
		id: 'g1',
		balloonText: 'Open:<b>[[open]]</b><br>Low:<b>[[low]]</b><br>High:<b>[[high]]</b><br>Close:<b>[[close]]</b><br>',
		closeField: 'close',
		fillColors: '#ffffff',
		highField: 'high',
		lineColor: '#111111',
		lineAlpha: 1,
		lowField: 'low',
		fillAlphas: '0.9',
		negativeFillColors: '#db4c3c',
		negativeLineColor: '#db4c3c',
		openField: 'open',
		title: 'Price:',
		type: 'candlestick',
		valueField: 'close' 
	}],
	chartCursor: {
		cursorPosition: 'mouse',
		selectWithoutZooming: true 
	},
	chartScrollBar: {
		graph: 'g1',
		graphType: 'line',
		scrollbarHeight: 30 
	},
	balloon: {
		borderThickness: 1,
		borderAlpha: 0.7,
		cornerRadius: 5,
		fillColor: '#ffff00',
		fillAlpha: 0.65,
		textAlign: 'right' 
	}
});
// Fetch historical data from Yahoo Finance (1 year max)
function getStock( opts, type, complete) {
	console.log( 'getStock ...start' );
	var defs = {
		desc: false,
		baseURL: 'http://query.yahooapis.com/v1/public/yql?q=',
		query: {
			quotes: 'select * from yahoo.finance.quotes where symbol = "{stock}" | sort(field="{sortBy}", descending="{desc}")',
			historicaldata: 'select * from yahoo.finance.historicaldata where symbol = "{stock}" and startDate = "{startDate}" and endDate = "{endDate}"'
		},
		suffixURL: {
			quotes: '&env=store://datatables.org/alltableswithkeys&format=json&callback=?',
			historicaldata: '&env=store://datatables.org/alltableswithkeys&format=json&callback=?'
		}
	};
	opts = opts || {};
	if (!opts.stock) {
		complete('No stock defined');
		return;
	}
	var query = defs.query[type]
	.replace('{stock}', opts.stock)
	.replace('{sortBy}', defs.sortBy)
	.replace('{desc}', defs.desc)
	.replace('{startDate}', opts.startDate)
	.replace('{endDate}', opts.endDate)

	var url = defs.baseURL + query + (defs.suffixURL[type] || '');
	$.getJSON( url, function( data ) {
		var err = null;
		if( !data || !data.query ) {
			err = true;
		}
		complete( err, !err && data.query.results );
	});
	console.log( 'getStock ...end' );
}
// Load stock data from Yahoo Finance based on symbol (String), start and end (Date)
function loadStockData()
{
	console.log('loadStockData()...start');
	$( '#progressbar' ).show();
	var data, err;
	var symbol = $( '#symbol' ).val();
	var a = $( '#start-date' ).datepicker( 'getDate' ).toISOString().substr( 0, 10 );
	var b = $( '#end-date' ).datepicker( 'getDate' ).toISOString().substr( 0, 10 );
	getStock({ stock: symbol, startDate: a, endDate: b }, 'historicaldata', function( err, data ) {
		if( data === 'undefined' ) {
			alert( 'Error downloading data!' );
		}
		//console.log(data);
		chartData = [];
		for( var i=0; i < data.quote.length; i++ ) {
			var d = data.quote[i];
			//console.log( 'Date: ' + d.Date + ' Open: ' + d.Open + ' High: ' + d.High + ' Low: ' + d.Low + ' Close: ' + d.Close );
			var newDate = new Date( $.datepicker.parseDate( 'yy-mm-dd', d.Date ));
			chartData.unshift( { // Add new data to the beginning of the array, as Yahoo data is earliest first.
				date: newDate,
				open: parseFloat( d.Open ),
				high: parseFloat( d.High ),
				low: parseFloat( d.Low ),
				close: parseFloat( d.Close )
			});
		}
		// Update chart
		chart.dataProvider = chartData;
		chart.validateData();
		chart.validateNow();
		// Add chart listeners and setup scrollbar for the 1st time
		if( !flag_chart ) {
			console.log( 'Adding chart listeners...' );
			chart.addListener( 'rendered', function() {
				console.log( 'Chart updated!!' );
				$( '#progressbar' ).hide();
			});
			chart.chartCursor.addListener( 'selected', function(event) {
				var d1 = new Date( event.start );
				var d2 = new Date( event.end );
				updateEntryExitDates( d1, d2 );
				updatePortfolio();
			});
			// Scrollbar
			var chartScrollbar = new AmCharts.ChartScrollbar();
			chartScrollbar.graph = 'g1';
			chartScrollbar.graphType = 'line';
			chartScrollbar.scrollbarHeight = 30;
			chart.addChartScrollbar(chartScrollbar);
			flag_chart = true;
		}	
		// Update all user-inputs when chart data is updated
		updateEntryDate();
		updateExitDate();
		updateExpiryDate();
		updateStrikes();
		updatePortfolio();	
	});
	console.log('loadStockData()....end');
}
// Return Stock Price (for entry/exit) based on chart date
function getStockPrice( date ) {
	var x1 = chart.categoryAxis.dateToCoordinate( date );
	return chartData[ chart.categoryAxis.xToIndex( x1 ) ].close;
}
// Update stock prices and highlight chart region based on Entry/Exit dates
function updateEntryExitDates( entryDate, exitDate ) {
	// Update portfolio with new start/end data
	$( '#entry-date' ).datepicker( 'setDate', entryDate );	
	$( '#entry-date' ).triggerHandler( 'change' );
	$( '#exit-date' ).datepicker( 'setDate', exitDate );
	$( '#exit-date' ).triggerHandler( 'change' );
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
	if( pnl < 0 ) {
		var pnlText = '(loss = ' + dRound( pnl, 2 ) + ')';
	} else {
		var pnlText = '(profit = ' + dRound( pnl, 2 ) + ')';
	}
	guide.label = pid.toUpperCase() + ' ' + dir.toUpperCase() + ' ' + strike + ' ' + type.toUpperCase() + ' ' + pnlText;
	chart.valueAxes[0].addGuide( guide ); 
}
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
function setValue( pid, name, value, decimal ) {
	$( pid + '-' + name ).val( dRound( value, decimal ));
}
function calcPortfolio( pid ) { 
	//console.log('calcPortfolio....start');
	var pn = '#p' + pid[2];
	var s;
	if( pid[1] === "p" ) { 
		s = "#entry-"; 
	} else { 
		s = "#exit-"; }
	var start = new Date( $.datepicker.parseDate( 'dd M-yy', $( s + 'date' ).val()));
	var end = new Date( $.datepicker.parseDate( 'dd M-yy', $( pn + '-exp' ).val()));
	//console.log( 'Start: ' + start + ' End: ' + end );
	var dte = diffDays( start, end ); 
	OptionBSM.stock = $( s + 'stock' ).val();
	OptionBSM.strike = $( pn + '-strike' ).val(); // Strike price doesn't change
	OptionBSM.time = dte/365;
	OptionBSM.vol = $( s + 'vol' ).val() / 100;
	//console.log( 'DTE: ' + dte + ' Stock: ' + OptionBSM.stock +  ' Strike: ' + OptionBSM.strike + ' Time: ' + OptionBSM.time + ' Vol: ' + OptionBSM.vol );
	OptionBSM.calculate();
	//console.log( 'Call Price: ' + OptionBSM.callPrice + ' Intrinsic: ' + OptionBSM.callInt +  ' Extrinsic: ' + OptionBSM.callExt );
	//console.log( 'Put Price: ' + OptionBSM.putPrice + ' Intrinsic: ' + OptionBSM.putInt +  ' Extrinsic: ' + OptionBSM.putExt );
	if( $( pn + '-type' ).val() === 'call' ) {
		setValue( pid, 'prem', OptionBSM.callPrice, 2 );
		$( pid + '-prem' ).attr( 'title', 'Intrinsic = ' + dRound( OptionBSM.callInt, 2 ) + ', Extrinsic = ' + dRound( OptionBSM.callExt, 2 ));
		setValue( pid, 'd', OptionBSM.callDelta, 4 );
		setValue( pid, 't', OptionBSM.callTheta, 4 ); 
	} else {
		setValue( pid, 'prem', OptionBSM.putPrice, 2 );
		$( pid + '-prem' ).attr( 'title', 'Intrinsic = ' + dRound( OptionBSM.putInt, 2 ) + ', Extrinsic = ' + dRound( OptionBSM.putExt, 2 ));
		setValue( pid, 'd', OptionBSM.putDelta, 4 );
		setValue( pid, 't', OptionBSM.putTheta, 4 );
	}
	setValue( pid, 'g', OptionBSM.gamma, 4 );
	setValue( pid, 'v', OptionBSM.vega, 4 );
	//console.log('calcPortfolio....end');
}
function updatePortfolio () {
	console.log('updatePortfolio()...start');
	var totalPnl = 0;
	for( var i = 1; i <= 4; i++ ) {
		// Copy common input parameters to all portfolios
		//$( '#p' + i + '-exp' ).val( $( '#p1-exp' ).val());
		$( '#p' + i + '-entry-vol' ).val( $( '#entry-vol' ).val());
		$( '#p' + i + '-exit-vol' ).val( $( '#exit-vol' ).val());
		var pn = '#p' + i;
		var qn = '#q' + i;	
		calcPortfolio( pn );
		calcPortfolio( qn );
		
		// Calculate P/L
		var p_prem = dRound( $( pn + '-prem' ).val(), 2 );
		var q_prem = dRound( $( qn + '-prem' ).val(), 2 );
		if( $( pn + '-dir' ).val() === 'long' ) {
			var pnl = q_prem - p_prem;
		} else {
			var pnl = p_prem - q_prem;
		}
		setValue( qn, 'pnl', pnl, 2 );
		if( $( pn + '-check' ).is( ':checked' )) {
			totalPnl = totalPnl + pnl;
		}
	}
	totalPnl = dRound( totalPnl, 2 );
	$( '.box-pnl' ).removeClass( 'box-pnl-profit' );
	$( '.box-pnl' ).removeClass( 'box-pnl-loss' );
	if( totalPnl < 0 ) {
		$( '.box-pnl' ).addClass( 'box-pnl-loss' );
		$( '.box-pnl' ).html( 'Loss = ' + totalPnl );
	} else {
		$( '.box-pnl' ).addClass( 'box-pnl-profit' );
		$( '.box-pnl' ).html( 'Profit = ' + totalPnl );
	}
	console.log('updatePortfolio()...end');
}
// Update stock price and vertical chart guides
function updateEntryDate() {
	var d = $( '#entry-date' ).datepicker( 'getDate' );
	//$( '#exit-date' ).datepicker( 'option', 'minDate', d );
	//$( '#p1-exp' ).datepicker( 'option', 'minDate', d );
	if( flag_chart ) {
		$( '#entry-stock' ).val( dRound( getStockPrice( d ), 2 ));
		chart.categoryAxis.guides[0].date = d;
		chart.validateNow();
	}
} 
function updateExitDate( step ) {
	var d = $( '#exit-date' ).datepicker( 'getDate'); 
	if( step === 1 || step === -1 ) {
		d.setDate( d.getDate() + step ); 
		$( '#exit-date' ).datepicker( 'setDate', d );
	}
	//$( '#entry-date' ).datepicker( 'option', 'maxDate', d );
	if( flag_chart ) {
		$( '#exit-stock' ).val( dRound( getStockPrice( d ), 2 ));
		d.setDate( d.getDate() + 1 );
		chart.categoryAxis.guides[0].toDate = d;
		chart.validateNow();
	}
	updatePortfolio();
}
// Reload all strike price guides
function updateStrikes() {
	chart.valueAxes[0].guides = [];
	for( var i=1; i <= 4; i++ ) {
		if( $( '#p' + i + '-check' ).is( ':checked' )) {
			addHorizontalGuide( '#p' + i );
		}
	}
	chart.validateNow();
}
// Update expiry date vertical chart guide
function updateExpiryDate() {
	if( flag_chart ) {
		for( var i=1; i <= 4; i++ ) {
			if( $( '#p' + i + '-check' ).is( ':checked' )) {
				chart.categoryAxis.guides[i].date = $( '#p' + i + '-exp' ).datepicker( 'getDate' );
				chart.categoryAxis.guides[i].label = '#P' + i + ' - ' + $( '#p' + i + '-exp' ).val();
			} else {
				chart.categoryAxis.guides[i].date = 0;
			}
		}
		chart.validateNow();
	}
}
// Change text colour of inactive positions
function updateActivePositions() {
	$( '.inactive' ).removeClass( 'inactive' );
	for( var i=1; i <= 4; i++ ) {
		if( !$( '#p' + i + '-check' ).is( ':checked' )) {
			$( '#p' + i + '-entry-vol' ).addClass( 'inactive' );
			$( '#p' + i + '-exp' ).addClass( 'inactive' );
			$( '#p' + i + '-dir' ).addClass( 'inactive' );
			$( '#p' + i + '-type' ).addClass( 'inactive' );
			$( '#p' + i + '-strike' ).addClass( 'inactive' );
			$( '#p' + i + '-prem' ).addClass( 'inactive' );
			$( '#p' + i + '-exit-vol' ).addClass( 'inactive' );
			$( '#q' + i + '-prem' ).addClass( 'inactive' );
			$( '#q' + i + '-pnl' ).addClass( 'inactive' );
		}
	}
}
$(document).ready(function() {
	// Init model
	console.log('document.ready()');
	$( '.date' ).datepicker({ dateFormat: 'dd M-y' });
	$( '#entry-date' ).val( '01 May-13' );
	$( '#entry-stock' ).val( 160 );
	$( '#entry-vol' ).val( 20 );
	$( '#p1-exp' ).val( '31 Jul-13' );
	$( '#p2-exp' ).val( '31 Jul-13' );
	$( '#p3-exp' ).val( '31 Jul-13' );
	$( '#p4-exp' ).val( '31 Jul-13' );
	$( '#p1-strike' ).val( 135 );
	$( '#p2-strike' ).val( 140 );
	$( '#p3-strike' ).val( 160 );
	$( '#p4-strike' ).val( 170 );
	$( '#exit-date' ).val( '01 Jul-13' );
	$( '#exit-stock' ).val( 170 );
	$( '#exit-vol' ).val( 20 );
	$( '#start-date' ).val( '30 Aug-12' );
	$( '#end-date' ).val( '30 Aug-13' );
	updatePortfolio();
	updateActivePositions();
	// Init UI
	$( document ).tooltip({	track: true	});
	$( 'button' ).button();
	$( '.table-head input' ).button();
	$( '.hide-greeks, .hide-detail' ).hide();
	$( '#progressbar' ).progressbar( { value: false } );
	$( '#progressbar' ).hide();

	$( '.box-portfolio' ).draggable({ stack: '.box-portfolio', scroll: false });
	$( '.box-chart-buttons' ).draggable({ stack: '.box-chart-buttons', scroll: false });
	$( '.box-controls' ).draggable({ stack: '.box-controls', scroll: false });
	$( '.box-pnl' ).draggable({ stack: '.box-pnl', scroll: false });
	$( '.spinner' ).spinner ({
		min: 0
	});	
	// Handlers for box-portfolio
	$( '#input-portfolio, #input-controls' ).on( 'change spinstop', function() {
		updatePortfolio();
	});
	$( '.btn-zoomin' ).on( 'click', function() {
		$( '.hide-detail' ).toggle( 'fade' );
	});
	$( '.table-head, #p1-exp, #p2-exp, #p3-exp, #p4-exp' ).on( 'change', function() {
		updateExpiryDate();
	});
	$( '.table-head' ).on( 'change', function() {
		updateActivePositions();
	});
	$( '.table-head, .input-option' ).on( 'change spinstop', function() {
		updateStrikes();
	});
	$( '.btn-greek' ).hover( // Show greeks when hovering over icon 'i'
		function() {
			var s = '#' + this.id.substr( 0, 9 );
			$( s ).show();
			$( s ).position({ 
				my: "left+3 top-3",
				of: this,
				collision: "fit"
			});
		}, 
		function() { 
			$( '#' + this.id.substr( 0, 9 )).hide(); 
		}
	);
	// Handlers for box-chart-buttons
	$( '.btn-load' ).on( 'click', function() {
		loadStockData();
		var d = $( '#end-date' ).datepicker( 'getDate'); 
		$( '#exit-date' ).datepicker( 'option', 'maxDate', d );
	});
	$( '#start-date').on( 'change', function() {
		var t = this.value;
		var a = t.split( '-' );
		var maxDate = a[0] + '-' + ( parseInt( a[1] ) + 1 );
		$( '#end-date, #entry-date' ).datepicker( 'option', 'maxDate', maxDate );
		$( '#end-date, #entry-date' ).datepicker( 'option', 'minDate', t );
		//$( '#end-date, #entry-date, #exit-date, #p1-exp' ).datepicker( 'option', 'maxDate', maxDate );
		//$( '#end-date, #entry-date, #exit-date, #p1-exp' ).datepicker( 'option', 'minDate', t );
	})
	$( '#end-date').on( 'change', function() {
		var t = this.value;
		var a = t.split( '-' );
		var minDate = a[0] + '-' + ( parseInt( a[1] ) - 1 );
		$( '#start-date, #exit-date' ).datepicker( 'option', 'maxDate', t );
		$( '#start-date, #exit-date' ).datepicker( 'option', 'minDate', minDate );
		//$( '#start-date, #entry-date, #exit-date, #p1-exp' ).datepicker( 'option', 'maxDate', t );
		//$( '#start-date, #entry-date, #exit-date, #p1-exp' ).datepicker( 'option', 'minDate', minDate );
	})
	$( '#symbol').on( 'blur', function() {
		this.value = this.value.toUpperCase();
	});
	// Handlers for box-controls
	$( '#entry-date').on( 'change', function() {
		updateEntryDate();
	});
	$( '#exit-date').on( 'change', function() {
		updateExitDate();
	});
	$( '.btn-exitdate-fwd' ).on( 'click', function() {
		updateExitDate( 1 );
	});
	$( '.btn-exitdate-back' ).on( 'click', function() {
		updateExitDate( -1 );
	});
	$( '.btn-refresh-entry-stock' ).on( 'click', function() {
		updateEntryDate();
	});
	$( '.btn-refresh-exit-stock' ).on( 'click', function() {
		updateExitDate();
	});
});