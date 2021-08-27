/* The Black and Scholes (1973) Stock option formula */
/*
S=Stock price
X=Strike price
T=Years to maturity
r= Risk-free rate
v=Volatility
*/
 
function optionBSM(PutCallFlag, S, X, T, r, v) {

var d1, d2;
d1 = (Math.log(S / X) + (r + v * v / 2.0) * T) / (v * Math.sqrt(T));
d2 = d1 - v * Math.sqrt(T);


if (PutCallFlag== "c")
return S * CND(d1)-X * Math.exp(-r * T) * CND(d2);
else
return X * Math.exp(-r * T) * CND(-d2) - S * CND(-d1);

}

function d1(S,X,T,r,v) { return ((Math.log(S / X) + (r + v * v / 2.0) * T) / (v * Math.sqrt(T))); }
function d2(S,X,T,r,v) { return (d1(S,X,T,r,v) - v * Math.sqrt(T)); }

function callPremium( S,X,T,r,v ) { return (S * CND(d1(S,X,T,r,v))-X * Math.exp(-r * T) * CND(d2(S,X,T,r,v))); }
function putPremium( S,X,T,r,v )  { return (X * Math.exp(-r * T) * CND(-d2(S,X,T,r,v)) - S * CND(-d1(S,X,T,r,v))); }

function callDelta( S,X,T,r,v ) { return (CND(d1(S,X,T,r,v))); }
function putDelta( S,X,T,r,v )  { return (CND(d1(S,X,T,r,v)) - 1); }

function callTheta( S,X,T,r,v ) { return ((-( S * (Math.exp( -(Math.pow(d1(S,X,T,r,v), 2))/2 ) / Math.sqrt( 2 * Math.PI )) * v)/(2 * Math.sqrt(T)) - r * X * Math.exp( -(r * T)) * CND( d2(S,X,T,r,v)))/365); }
function putTheta( S,X,T,r,v )  { return ((-( S * (Math.exp( -(Math.pow(d1(S,X,T,r,v), 2))/2 ) / Math.sqrt( 2 * Math.PI )) * v)/(2 * Math.sqrt(T)) + r * X * Math.exp( -(r * T)) * CND(-d2(S,X,T,r,v)))/365); }

function gamma( S,X,T,r,v ) { return ((Math.exp( -(Math.pow(d1(S,X,T,r,v), 2))/2 ) / Math.sqrt( 2 * Math.PI )) / ( S * v * Math.sqrt(T) )); }
function vega( S,X,T,r,v ) { return (S * Math.sqrt(T) * (Math.exp( -(Math.pow(d1(S,X,T,r,v), 2))/2 ) / Math.sqrt( 2 * Math.PI )) / 100); }

function optionGreek( greekFlag, putCallFlag, S,X,T,r,v ) {
  switch( greekFlag.toUpperCase() ) {
    case "DELTA":
      if( putCallFlag === "c" ) return callDelta( S,X,T,r,v );
      if( putCallFlag === "p" ) return putDelta( S,X,T,r,v );
      break;
    case "GAMMA":
      return gamma( S,X,T,r,v );
      break;
    case "VEGA":
      return vega( S,X,T,r,v );
      break;
    case "THETA":
      if( putCallFlag === "c" ) return callTheta( S,X,T,r,v );
      if( putCallFlag === "p" ) return putTheta( S,X,T,r,v );
      break;
    default:
      return "greekFlag not found";
  }      
}

/* The Cummulative Normal distribution function: */

function CND(x) {

var a1, a2, a3, a4 ,a5, k ;
a1 = 0.31938153, a2 =-0.356563782, a3 = 1.781477937, a4= -1.821255978 , a5= 1.330274429;
if(x<0.0)
  return 1-CND(-x);
else
  k = 1.0 / (1.0 + 0.2316419 * x);
return 1.0 - Math.exp(-x * x / 2.0)/ Math.sqrt(2*Math.PI) * k
* (a1 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429)))) ;
}
/* Round "value"" to nearest "factor" multiple */

function mRound(value, factor) {
    return Math.round(value / factor) * factor;
}

function dRound(value, decimal) {
    var x = Math.pow( 10, decimal );
    return Math.round( value*x )/x
};
/*
delta_C.value	= Round6(NormDist(d1.value));
delta_P.value	= Round6(NormDist(d1.value) - 1);
gamma.value		= Round6((Math.exp( -(Math.pow(d1.value, 2))/2 ) / Math.sqrt( 2 * Math.PI )) / ( S * sigma * Math.sqrt(T) ));
vega.value		= Round6(S * Math.sqrt(T) * (Math.exp( -(Math.pow(d1.value, 2))/2 ) / Math.sqrt( 2 * Math.PI )) / 100);
theta_C.value	= Round6((-( S * (Math.exp( -(Math.pow(d1.value, 2))/2 ) / Math.sqrt( 2 * Math.PI )) * sigma)/(2 * Math.sqrt(T)) - Rf * X * Math.exp( -(Rf * T)) * NormDist(d2.value)) / 365);
theta_P.value	= Round6((-( S * (Math.exp( -(Math.pow(d1.value, 2))/2 ) / Math.sqrt( 2 * Math.PI )) * sigma)/(2 * Math.sqrt(T)) + Rf * X * Math.exp( -(Rf * T)) * NormDist(-d2.value)) / 365);
rho_C.value		= Round6(X * T * Math.exp( - (Rf * T) ) * NormDist(d2.value) / 100);
rho_P.value		= Round6(-X * T * Math.exp( - (Rf * T) ) * NormDist(-d2.value) / 100);
function Round6(n)
{
	X = n * 1000000;
	X= Math.round(X);
	return X / 1000000;
}
*/

