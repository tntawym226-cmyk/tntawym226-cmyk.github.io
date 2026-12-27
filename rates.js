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
    emergency:{
      2026:{rate:0.01,payer:"employer"},
      2027:{rate:0.01,payer:"employer"}
    },
    emergencySource:{ar:"قانون ١٥٦ لسنة ٢٠٠٢، م٣ — الـ١٪ على المنشأة مش على العامل",
      en:"Law 156/2002 art. 3 - the 1% is on the employer, not the worker",
      url:"https://fahmqanon.com/laws/156-2002/3"},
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
  },
  electricity:{
    tariff:{
      "2026-04":{label:{ar:"تعريفة أبريل ٢٠٢٦",en:"April 2026 tariff"},
        slabs:[[50,68],[100,78],[200,95],[350,155],[650,195]],
        reprice:[[1000,210],[1e9,258]],
        fees:[[50,1],[100,2],[200,6],[350,11],[650,15],[1000,25],[1e9,40]],
        codeRate:274,codeFee:9,
        source:{ar:"جهاز تنظيم مرفق الكهرباء — تعريفة أبريل ٢٠٢٦ وقرارَي ٢٠٢٦",
                en:"EgyptERA — April 2026 tariff plus the 2026 decisions",
                url:"https://egyptera.org/en/TarrifApril2026.aspx",
                note:{ar:"الشرائح الست الأولى (٦٨ / ٧٨ / ٩٥ / ١٥٥ / ١٩٥ قرش، وفوق ٦٥٠ بـ٢١٠) من جدول الجهاز المنشور. الشريحة السابعة (أكثر من ١٠٠٠ ك.و.س) بـ٢٥٨ قرش من قرار أبريل ٢٠٢٦، والعدّاد الكودي بـ٢٧٤ قرش من قرار أغسطس ٢٠٢٦ — مطبّقين على الفواتير. جدول الجهاز لسه بأرقام قديمة (٢٢٣)، وحاسبة الجهاز نفسها لسه على تعريفة ٢٠٢٤/٢٠٢٥.",
                     en:"The first six slabs (68 / 78 / 95 / 155 / 195 piasters, 210 above 650 kWh) come from EgyptERA's published table. The seventh slab (above 1,000 kWh) is 258 piasters under the April 2026 decision and coded meters are 274 under the August 2026 decision, both applied to bills. EgyptERA's table still shows the older 223 figure and its calculator still runs the 2024/2025 tariff."}}
    }
  },
  overtime:{
    effective:"2025-09-01",
    day:0.35,night:0.70,
    maxPresence:12,dayHours:8,weekHours:48,noticeDays:7,
    law:{ar:"قانون العمل ١٤ لسنة ٢٠٢٥",en:"Labour Law 14/2025"},
    nightDef:{ar:"الليل: من غروب الشمس لشروقها (م١)",en:"Night runs from sunset to sunrise (art 1)"},
    source:{ar:"قانون العمل ١٤ لسنة ٢٠٢٥ — م١ (تعريف الليل) وم١١٧ (٨ ساعات يوميًا / ٤٨ أسبوعيًا) وم١٢١ (٣٥٪ نهارًا و٧٠٪ ليلًا). سارٍ من ١ سبتمبر ٢٠٢٥.",
      en:"Labour Law 14/2025 — art 1 (the definition of night), art 117 (8 hours a day / 48 a week) and art 121 (35% by day, 70% by night). In force 1 September 2025.",
      url:"https://fahmqanon.com/laws/14-2025/121"},
    decree:{ar:"قرار وزير العمل ٢٩١ لسنة ٢٠٢٥ — سجل التشغيل الإضافي وإخطار مديرية العمل في ٧ أيام",
      en:"Minister of Labour decree 291/2025 — the overtime register and the 7-day notice to the labour directorate",
      url:"https://lawhub.info/eg/?p=17302",date:"2025-12-30"}
  },
  gratuity:{
    effective:"2025-09-01",
    law:{ar:"قانون العمل ١٤ لسنة ٢٠٢٥",en:"Labour Law 14/2025"},
    rates:{
      fixedTerm:{monthsPerYear:1,art:154},
      economic:{first5:1,after:1.5,art:241},
      after60:{first5:0.5,after:1,art:172}
    },
    source:{ar:"قانون العمل ١٤ لسنة ٢٠٢٥ — م١٥٤ و٢٤١ و١٧٢ و٦. سارٍ من ١ سبتمبر ٢٠٢٥.",
      en:"Labour Law 14/2025 — arts 154, 241, 172 and 6. In force 1 September 2025.",
      url:"https://fahmqanon.com/laws/14-2025/154"}
  },
  pension:{
    effective:"2019-08-22",
    factorAt60:45,
    capShare:0.8,
    floorShare:0.65,
    minMonths:180,
    earlyMonths:300,
    earlyMinShare:0.5,
    retireAge:{employee:60,selfEmployed:65},
    unify:{age:65,from:"2040-07-01"},
    source:{ar:"قانون التأمينات الاجتماعية والمعاشات ١٤٨ لسنة ٢٠١٩ — م٢١ و٢٤ والجدول ٥. سن التقاعد والأرقام من الهيئة القومية للتأمين الاجتماعي.",
      en:"Social Insurance and Pensions Law 148/2019 — arts 21 and 24 and Table 5. Retirement age and figures from NOSI.",
      url:"https://fahmqanon.com/laws/148-2019/24"}
  },
  freelance:{
    effective:"2019-08-20",
    employerShare:0.21,
    irregularShare:0.09,
    treasuryShare:0.12,
    raiseEveryYears:7,
    raisePoints:0.01,
    raiseCap:0.26,
    retireAge:65,
    source:{ar:"قانون التأمينات الاجتماعية والمعاشات ١٤٨ لسنة ٢٠١٩ — م١٩ (النسب) وم١ بند ١٠ (سن ٦٥). النص من الهيئة القومية للتأمين الاجتماعي.",
      en:"Social Insurance and Pensions Law 148/2019 — art 19 (rates) and art 1 item 10 (age 65). Text from NOSI.",
      url:"https://fahmqanon.com/laws/148-2019/19"}
  },
  oldrent:{
    effective:"2025-08-05",
    annual:0.15,
    interim:250,
    residential:{
      years:7,endsOn:"2032-08-05",
      multiplier:{prime:20,mid:10,econ:10},
      floor:{prime:1000,mid:400,econ:250}
    },
    commercial:{years:5,endsOn:"2030-08-05",multiplier:5},
    source:{ar:"قانون ١٦٤ لسنة ٢٠٢٥ — م٢ و٤ و٥ و٦ و١٠. الجريدة الرسمية عدد ٣١ (مكرر) ٤ أغسطس ٢٠٢٥، سارٍ من ٥ أغسطس ٢٠٢٥.",
      en:"Law 164/2025 — arts 2, 4, 5, 6 and 10. Official Gazette No. 31 (supplement), 4 August 2025, in force 5 August 2025.",
      url:"https://projects.sharkia.gov.eg/legislations/file/171"}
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
          emergency:R.salary.emergency[iy]||R.salary.emergency[ty],
          emergencySource:R.salary.emergencySource,
          share:R.salary.share[year]||R.salary.share[iy],source:R.salary.source[year]||R.salary.source[iy]};
}
function elec(y,m){
  y=y||cairoYear();
  var t=R.electricity.tariff,keys=Object.keys(t).sort(),pick=null;
  var now=(y*100)+((m===undefined)?(new Date().getMonth()+1):m);
  keys.forEach(function(k){var p=k.split("-");var v=(+p[0]*100)+(+p[1]);if(v<=now)pick=k;});
  if(!pick)pick=keys[0];
  var d=t[pick];
  return {key:pick,year:+pick.split("-")[0],month:+pick.split("-")[1],current:pick===keys[keys.length-1],
          slabs:d.slabs,reprice:d.reprice,fees:d.fees,codeRate:d.codeRate,codeFee:d.codeFee,
          label:d.label,source:d.source,note:d.source.note};
}
window.TANTAWE_RATES={data:R,year:cairoYear,pickYear:pickYear,salary:salary,electricity:elec,overtime:function(){return R.overtime;},gratuity:function(){return R.gratuity;},pension:function(){return R.pension;},oldrent:function(){return R.oldrent;},freelance:function(){return R.freelance;}};
})();
