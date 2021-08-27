/*
Jquery with Dates
-----------------
*/
$.datepicker.formatDate( format, date, settings ) // Date --> String
	var string = $.datepicker.formatDate( 'dd M-yy', Date(...) )
$.datepicker.parseDate( format, value, settings ) // String --> Date
	var date = new Date( $.datepicker.parseDate( 'dd M-yy', '12 May-13' ))

Formats:
d - day of month (no leading zero)
dd - day of month (two digit)
o - day of year (no leading zeros)
oo - day of year (three digit)
D - day name short
DD - day name long
m - month of year (no leading zero)
mm - month of year (two digit)
M - month name short
MM - month name long
y - year (two digit)
yy - year (four digit)

var currentDate = $( ".selector" ).datepicker( "getDate" );
$( ".selector" ).datepicker( "setDate", "10/12/2012" );

-----------------------


<tr class='hide-detail'>
		<td>Entry Date</td>
		<td><input id='entry-date' class='date' type='text'></td>
		<td><input id='p2-entry-date' readonly></td>
		<td><input id='p3-entry-date' readonly></td>
		<td><input id='p4-entry-date' readonly></td>
</tr>
<tr class='hide-detail'>
		<td>Stock Price ($)</td>
		<td><input id='entry-stock' type='number'></td>
		<td><input id='p2-entry-stock' readonly></td>
		<td><input id='p3-entry-stock' readonly></td>
		<td><input id='p4-entry-stock' readonly></td>
</tr>

<tr class='hide-detail'>
        <td>Exit Date</td>
        <td><input id='exit-date' class='date' type='text'></td>
		<td><input id='p2-exit-date' readonly></td>
		<td><input id='p3-exit-date' readonly></td>
		<td><input id='p4-exit-date' readonly></td>
</tr><tr class='hide-detail'>
        <td>Stock Price ($)</td>
        <td><input id='exit-stock' type='number'></td>
		<td><input id='p2-exit-stock' readonly></td>
		<td><input id='p3-exit-stock' readonly></td>
		<td><input id='p4-exit-stock' readonly></td>
</tr>

    // EXPORT MENU
	chart.exportConfig = {
		menuTop: '41px',
		menuLeft: '42px',
		menuRight: 'auto',
		menuBottom: 'auto',
		menuItems: [{
			textAlign: 'center',
			onclick: function () {},
			icon: 'http://www.amcharts.com/lib/3/images/export.png',
			iconTitle: 'Save chart as an image',
			items: [{
				title: 'JPG',
				format: 'jpg'
			}, {
				title: 'PNG',
				format: 'png'
			}]
		}],
		menuItemOutput:{
			fileName:"amChart"
		}
	};
	
	// To be added as part of chart initialisation
	// CURSOR
    chartCursor = new AmCharts.ChartCursor();
	chartCursor.addListener( 'selected', function(event) {
		var d1 = new Date( event.start );
		var d2 = new Date( event.end );
		updateEntryExitDates( d1, d2 );
		updatePortfolio();
	});
    chart.addChartCursor(chartCursor);
    // Vertical guide to show Expiry Date
	var guide = new AmCharts.Guide;
	var guideDate = $.datepicker.parseDate( 'dd M-yy', $( '#p1-exp' ).val());
	chart.categoryAxis.addGuide( guide ); 
	// Vertical guide (range) to show Start/End dates
	var guide2 = new AmCharts.Guide;
	guideDate = $.datepicker.parseDate( 'dd M-yy', $( '#entry-date' ).val());
	guide2.date = guideDate;
	guideDate = $.datepicker.parseDate( 'dd M-yy', $( '#exit-date' ).val());
	guide2.toDate = guideDate;
	chart.categoryAxis.addGuide( guide2 ); 
	
	
		
var chart, chartDate, chartIndex, chartCursor, chartDay = 0, 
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
	chart.dataDateFormat = 'DD MMM-YY';

    // AXES
    // category
    var categoryAxis = chart.categoryAxis;
    categoryAxis.parseDates = true; // as our data is date-based, we set parseDates to true
    categoryAxis.minPeriod = 'DD'; // our data is daily, so we set minPeriod to DD
    // Vertical guide to show Expiry Date
	var guide = new AmCharts.Guide;
	var guideDate = $.datepicker.parseDate( 'dd M-yy', $( '#p1-exp' ).val());
	guide.date = guideDate;
	guide.lineAlpha = 1;
	guide.lineColor = '#3333cc';
	guide.lineThickness = 2;
	guide.dashLength = 10;
	guide.inside = true;
	guide.label = 'Expiry: ' + $( '#p1-exp' ).val();
	guide.labelRotation = 90;
	chart.categoryAxis.addGuide( guide ); 
	// Vertical guide (range) to show Start/End dates
	var guide2 = new AmCharts.Guide;
	guideDate = $.datepicker.parseDate( 'dd M-yy', $( '#entry-date' ).val());
	guide2.date = guideDate;
	guideDate = $.datepicker.parseDate( 'dd M-yy', $( '#exit-date' ).val());
	guide2.toDate = guideDate;
	guide2.fillAlpha = 0.3;
	guide2.fillColor = '#ffa500';
	chart.categoryAxis.addGuide( guide2 ); 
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
	
	chartCursor.addListener( 'selected', function(event) {
		var d1 = new Date( event.start );
		var d2 = new Date( event.end );
		updateEntryExitDates( d1, d2 );
	});
	chartCursor.selectWithoutZooming = true;
    chart.addChartCursor(chartCursor);

    // SCROLLBAR
    var chartScrollbar = new AmCharts.ChartScrollbar();
    chartScrollbar.graph = 'g1';
	chartScrollbar.graphType = 'line';
    chartScrollbar.scrollbarHeight = 30;
    chart.addChartScrollbar(chartScrollbar);

    // BALLOONS
    chart.balloon.borderThickness = 1;
    chart.balloon.borderAlpha = 0.7;
    chart.balloon.cornerRadius = 5;
    chart.balloon.fillColor = '#ffff00';
    chart.balloon.fillAlpha = 0.65;
    chart.balloon.textAlign = 'right';
    // WRITE
	//loadDefaultData();
	loadStockData();
	addHorizontalGuide( '#p1' );
	addHorizontalGuide( '#p2' );
	addHorizontalGuide( '#p3' );
	addHorizontalGuide( '#p4' );
    chart.write('chartdiv');
	chart.validateData();
});
