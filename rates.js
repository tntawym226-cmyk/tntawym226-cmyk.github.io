/* TANTAWE — الأرقام الرسمية اللي بتتغير بالتاريخ.
   TANTAWE — official figures that change with the date.

   كل رقم هنا مربوط بسنة سريانه. الصفحة بتقرأ سنة الجهاز بتوقيت القاهرة
   وبتاخد أرقام السنة دي. لو السنة الحالية لسه ملهاش مدخل، الصفحة بتفضل
   على آخر أرقام معروفة وبتقول إنها لسه ماتحدّثتش — مش بتخترع رقم.

   التحديث السنوي = تعديل الأرقام هنا بس، وبعدها bump لـ ?v= في الصفحات.

   2026: أجر الاشتراك ٢٧٠٠–١٦٧٠٠ · حصة الموظف ١١٪ · صاحب العمل ١٨٫٧٥٪
         (الهيئة القومية للتأمين الاجتماعي، بيان ٣٠ نوفمبر ٢٠٢٥)
   2027: أجر الاشتراك ٣٢٠٠–١٩٣٠٠ · حصة الموظف ١١٫٥٪ · صاحب العمل ١٩٫٢٥٪
         (الهيئة القومية للتأمين الاجتماعي، بيان ٢٢ ديسمبر ٢٠٢٦ — سارية من ١ يناير ٢٠٢٧)
   شرائح ضريبة المرتبات والإعفاء الشخصي ٢٠٬٠٠٠ جنيه: قانون ٧ لسنة ٢٠٢٤، مفيش تغيير في ٢٠٢٧.
   رسم صندوق تكريم الشهداء: ٠٫٠٥٪ من الأجر (قانون ١٦ لسنة ٢٠١٨ كما عدله قانون ٤ لسنة ٢٠٢١).
*/
(function(){
var BANDS=[[40000,0],[55000,0.10],[70000,0.15],[200000,0.20],[400000,0.225],[1200000,0.25],[1e15,0.275]];
var R={
  salary:{
    insurance:{
      2026:{min:2700,max:16700,employee:0.11,employer:0.1875},
      2027:{min:3200,max:19300,employee:0.115,employer:0.1925}
    },
    tax:{
      2026:{exemption:20000,martyrs:0.0005,bands:BANDS},
      2027:{exemption:20000,martyrs:0.0005,bands:BANDS}
    },
    share:{
      2026:{ar:"٩٪ شيخوخة + ١٪ مكافأة + ١٪ مرض",en:"9% old age + 1% reward + 1% sickness"},
      2027:{ar:"٩٫٥٪ شيخوخة + ١٪ مكافأة + ١٪ مرض",en:"9.5% old age + 1% reward + 1% sickness"}
    },
    source:{
      2026:{ar:"بيان الهيئة القومية للتأمين الاجتماعي ٣٠ نوفمبر ٢٠٢٥",en:"NOSI statement, 30 November 2025",
            url:"https://www.nosi.gov.eg/ar/News/Pages/2025-11-30.aspx"},
      2027:{ar:"بيان الهيئة القومية للتأمين الاجتماعي ٢٢ ديسمبر ٢٠٢٦",en:"NOSI statement, 22 December 2026",
            url:"https://sis.gov.eg/ar/%D8%A7%D9%84%D9%85%D8%B1%D9%83%D8%B2-%D8%A7%D9%84%D8%A5%D8%B9%D9%84%D8%A7%D9%85%D9%8A/%D8%A7%D9%84%D8%A3%D8%AE%D8%A8%D8%A7%D8%B1-%D9%88%D8%A7%D9%84%D8%AA%D9%82%D8%A7%D8%B1%D9%8A%D8%B1/%D8%A7%D9%84%D8%AA%D8%A3%D9%85%D9%8A%D9%86%D8%A7%D8%AA-%D8%B1%D9%81%D8%B9-%D8%A7%D9%84%D8%AD%D8%AF%D9%8A%D9%86-%D8%A7%D9%84%D8%A3%D8%AF%D9%86%D9%89-%D9%88%D8%A7%D9%84%D8%A3%D9%82%D8%B5%D9%89-%D9%84%D8%A3%D8%AC%D8%B1-%D8%A7%D9%84%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D9%83-%D8%A7%D9%84%D8%AA%D8%A3%D9%85%D9%8A%D9%86%D9%8A-%D8%A8%D8%AF%D8%A1-%D8%A7-%D9%85%D9%86-%D8%A3%D9%88%D9%84-%D9%8A%D9%86%D8%A7%D9%8A%D8%B1-2027/"}
    }
  }
};
function cairoYear(){
  try{return parseInt(new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",year:"numeric"}).format(new Date()),10);}
  catch(e){return new Date().getFullYear();}
}
function pickYear(map,y){
  var k=Object.keys(map).map(Number).sort(function(a,b){return a-b;}),use=null;
  for(var i=0;i<k.length;i++){if(k[i]<=y)use=k[i];}
  return use;
}
function salary(y){
  y=y||cairoYear();
  var iy=pickYear(R.salary.insurance,y),ty=pickYear(R.salary.tax,y);
  if(!iy||!ty)return null;
  var year=Math.min(iy,ty);
  return {year:year,current:year===y,effectiveFrom:year+"-01-01",
          insurance:R.salary.insurance[iy],tax:R.salary.tax[ty],
          share:R.salary.share[year]||R.salary.share[iy],source:R.salary.source[year]||R.salary.source[iy]};
}
window.TANTAWE_RATES={data:R,year:cairoYear,pickYear:pickYear,salary:salary};
})();
