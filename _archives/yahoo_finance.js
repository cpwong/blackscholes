/*
Yahoo Finance stock historical data, prices and details retrieval function written in Javascript, jQuery and YQL
v2013-08-05
(c) 2013 by Fincluster ltd - http://fincluster.com <dev@fincluster.com>

http://ichart.finance.yahoo.com/table.csv?s=QQQ&a=02&b=10&c=2010&d=04&e=27&f=2014
http://ichart.finance.yahoo.com/table.csv?s=[Symbol]&a=[start_month-1]&b=[start_date]&c=[start_year]&d=[end_month-1]&e=[end_date]&f=[end_year]
*/
function getStock(opts, type, complete) {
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
	$.getJSON(url, function(data) {
		var err = null;
		if (!data || !data.query) {
			err = true;
		}
		complete(err, !err && data.query.results);    
		console.log( 'getJSON completed!' );
	});
}

$(document).ready( function() {
	getStock({ stock: 'AAPL', startDate: '2012-10-01', endDate: '2013-12-31' }, 'historicaldata', function(err, data) {
		console.log(data);
		for( var i=0; i < data.quote.length; i++ ) {
			var d = data.quote[i];
			console.log( 'Date: ' + d.Date + 'Open: ' + d.Open + ' High: ' + d.High + ' Low: ' + d.Low + ' Close: ' + d.Close )
		}
	});
});

/* Usage Examples
	// For CSV

getStock({ stock: 'AAPL' }, 'quotes', function(err, data) {
    console.log(data);
});

getStock({ stock: 'AAPL', startDate: '2013-01-01', endDate: '2013-01-05' }, 'historicaldata', function(err, data) {
    console.log(data);
});
*/