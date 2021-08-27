
var firstDate = new Date( 2014, 0, 1 );
var curDate, expDate_1, expDate_2, expDate_3;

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
	var chainLen = 41;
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
	
	var dte_1 = diffDays( curDate, expDate_1 );
	var dte_2 = diffDays( curDate, expDate_2 );
	var dte_3 = diffDays( curDate, expDate_3 );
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

function initTable( tableID ) {	
	var dataSet = [];
	$( tableID ).dataTable( {
		'paging': false,
		'ordering': false,
		'info': false,
		'autoWidth': false,
		'data': dataSet,
		'columnDefs': [
			{ 'targets' : [0], 'title': 'Bid/Ask' },
			{ 'targets' : [1], 'title': 'Delta' },
			{ 'targets' : [2], 'title': 'Theta' },
			{ 'targets' : [3], 'title': 'Strike' },
			{ 'targets' : [4], 'title': 'Bid/Ask' },
			{ 'targets' : [5], 'title': 'Delta' },
			{ 'targets' : [6], 'title': 'Theta' },
			{ 'targets' : [7], 'title': 'Gamma' },
			{ 'targets' : [8], 'title': 'Vega' },
			{ 'targets' : [3], 'className': 'col-strike' },
			{ 'targets' : [4], 'className': 'right' },
			{ 'targets' : [0], 'className': 'right' },
			{ 'targets' : [2], 'className': 'col-negative' },
			{ 'targets' : [5], 'className': 'col-negative' },
			{ 'targets' : [6], 'className': 'col-negative' }
		]
	});	
}

// Update option chains 
$(document).ready(function() {
	// Init input form
	$( '#current-date' ).val( '01 Sep-20' );
	$( '#stock-price' ).val( 100 );
	$( '#volatility' ).val( 20 );
	$( '#expiry-date' ).val( '01 Sep-20' );

	// Init table
	initTable('#month1'); 
	initTable('#month2'); 
	initTable('#month3');

	// Init UI
	$( '#tabs' ).tabs();
	$( 'button' ).button();
	$( '.spinner' ).spinner ({ min:0 });
	$( '.date' ).datepicker({ dateFormat: 'dd M-y' });
	// Handlers
	$( '.update-external' ).click( function() {
		OptionBSM.stock = $( '#stock-price' ).val();
		OptionBSM.vol = $( '#volatility' ).val() / 100;
		curDate = new Date( $.datepicker.parseDate( 'dd M-yy', $( '#current-date' ).val()));
		expDate_1 = new Date( $.datepicker.parseDate( 'dd M-yy', $( '#expiry-date' ).val()));
		expDate_2 = new Date( XDate( expDate_1 ).addDays( 30 ));
		expDate_3 = new Date( XDate( expDate_2 ).addDays( 30 ));
		updateTables();
	});
	// Enable multiple row selection on option tables
	$('#month1 tbody').on( 'click', 'tr', function () {
        $(this).toggleClass('selected');
    } );
	$('#month2 tbody').on( 'click', 'tr', function () {
        $(this).toggleClass('selected');
    } );
	$('#month3 tbody').on( 'click', 'tr', function () {
        $(this).toggleClass('selected');
    } );
 
    $('#button').click( function () {
        alert( table.rows('.selected').data().length +' row(s) selected' );
    } );

});


