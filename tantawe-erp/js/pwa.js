/* تسجيل الـservice worker بتاع البرنامج.
   إشعار «فيه نسخة جديدة» وزر «تحديث» بقوا في /assets/updater.js — ملف واحد
   بيستخدمه كل تطبيق على الموقع، فمفيش نسخة تانية هنا تنسى أو تختلف.
   الـworker بيستنى (مفيش skipWaiting في التركيب) عشان اللي بيكتب فاتورة ما
   يتقطعش عليه شغله؛ اللي بيحرّكه هو زر «تحديث» بس. */
(function(){
  if(!('serviceWorker' in navigator))return;
  if(location.protocol!=='https:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')return;
  var build=(typeof window.BUILD==='string'&&window.BUILD)?window.BUILD:'';
  navigator.serviceWorker.register('sw.js?v='+(build||'0'),{scope:'./'}).catch(function(){});
})();
