# -*- coding: utf-8 -*-
"""One drawn cover per book, from what the book is about.

Every cover is original vector work: no photographs, nothing downloaded, no
licensed material. Each entry is (layout, palette, art):

  layout  where the title sits - top, bottom, band, full, medallion
  palette (paper light, paper dark, ink) - a different room per book, so the
          shelf reads as a shelf of books and not one template in twenty tints
  art     the drawing itself, in a 200x300 viewBox
"""

def A(**kw):
    return kw

ART = {}

# ---- 1. كليلة ودمنة: الأسد والثور تحت قمر -------------------------------
ART["kalila-wa-dimna"] = A(
    layout="bottom", pal=("#1E3A44", "#0E2229", "#E8D9B5"),
    art="""
    <circle cx="150" cy="66" r="26" fill="#E8D9B5" opacity=".9"/>
    <circle cx="141" cy="60" r="24" fill="#0E2229"/>
    <path d="M0 214c26-10 42-6 58 4 14 9 26 9 40 1 16-9 34-9 52 2 18 11 32 10 50-2v81H0z" fill="#0B1B20" opacity=".55"/>
    <g fill="#E8D9B5">
      <ellipse cx="70" cy="176" rx="34" ry="21"/>
      <path d="M98 168l22-12v10l-20 10z"/>
      <path d="M42 176c-8-14-4-28 8-32 4-1 7 4 3 6-6 4-8 12-5 20z"/>
      <path d="M52 196v18M74 196v18M92 196v18" stroke="#E8D9B5" stroke-width="5"/>
    </g>
    <g fill="#E8D9B5" opacity=".95">
      <path d="M120 196c-2-24 10-38 26-40 14-2 24 8 24 22 0 14-10 22-24 24z"/>
      <circle cx="168" cy="166" r="15"/>
      <path d="M176 152l8-12 5 14z"/>
      <path d="M128 196v18M148 196v18M166 196v18" stroke="#E8D9B5" stroke-width="5"/>
    </g>""")

# ---- 2. البخلاء: بيت بغدادي وسوق ----------------------------------------
ART["al-bukhala"] = A(
    layout="band", pal=("#C9A46A", "#8C6231", "#2B1B0C"),
    art="""
    <g fill="#2B1B0C" opacity=".85">
      <path d="M20 200V120h36v80zM62 200v-58h30v58zM100 200V96h40v104zM148 200v-64h32v64z"/>
      <path d="M20 120l18-22 18 22zM100 96l20-24 20 24z"/>
    </g>
    <g fill="#F3E4C6">
      <path d="M36 200v-34a10 10 0 0 1 20 0v34zM78 200v-26a8 8 0 0 1 16 0v26zM116 200v-40a10 10 0 0 1 20 0v40zM160 200v-28a8 8 0 0 1 16 0v28z"/>
    </g>
    <g fill="#2B1B0C">
      <path d="M0 236h200v10H0z"/>
      <path d="M14 222h28l-4 14H18zM150 222h30l-4 14h-22z"/>
    </g>
    <g stroke="#F3E4C6" stroke-width="2.4" fill="none" opacity=".8">
      <path d="M92 58v20M92 78l-10 14M92 78l10 14"/>
      <circle cx="92" cy="52" r="7"/>
    </g>""")

# ---- 3. البيان والتبيين: أشرطة كلام --------------------------------------
ART["al-bayan-wa-tabyin"] = A(
    layout="top", pal=("#14453F", "#07231F", "#EFE3C2"),
    art="""
    <g fill="none" stroke="#EFE3C2" stroke-width="3" opacity=".92">
      <path d="M18 150c30-18 62-18 92 0s52 16 72 0"/>
      <path d="M18 176c30-18 62-18 92 0s52 16 72 0" opacity=".75"/>
      <path d="M18 202c30-18 62-18 92 0s52 16 72 0" opacity=".5"/>
      <path d="M18 228c30-18 62-18 92 0s52 16 72 0" opacity=".3"/>
    </g>
    <g fill="#EFE3C2">
      <circle cx="46" cy="120" r="5"/><circle cx="82" cy="106" r="7"/><circle cx="122" cy="118" r="4.5"/>
      <circle cx="152" cy="100" r="6"/>
    </g>
    <path d="M60 66h80l-14 26H74z" fill="#EFE3C2" opacity=".9"/>
    <path d="M96 92l8 22 8-22z" fill="#EFE3C2" opacity=".9"/>""")

# ---- 4. الكامل في اللغة: القلم والمحبرة ---------------------------------
ART["al-kamil-fi-al-lugha"] = A(
    layout="bottom", pal=("#6B2233", "#370F1B", "#F2DDB8"),
    art="""
    <g fill="none" stroke="#F2DDB8" stroke-width="3">
      <path d="M60 40l26 96-8 22-26-22z"/>
      <path d="M60 40l18 96"/>
    </g>
    <path d="M78 158l8-22 26 22z" fill="#F2DDB8"/>
    <g fill="none" stroke="#F2DDB8" stroke-width="2.6" opacity=".85">
      <path d="M120 70c26 10 26 42 0 52"/>
      <path d="M134 56c40 18 40 68 0 86"/>
    </g>
    <path d="M46 196h108l-10 34H56z" fill="#F2DDB8" opacity=".92"/>
    <path d="M46 196h108v8H46z" fill="#370F1B" opacity=".5"/>""")

# ---- 5. العقد الفريد: العقد والجوهرة ------------------------------------
ART["al-iqd-al-farid"] = A(
    layout="band", pal=("#4A2B57", "#241029", "#F1DCA8"),
    art="""
    <path d="M100 40l34 46-34 46-34-46z" fill="none" stroke="#F1DCA8" stroke-width="3"/>
    <path d="M100 62l18 24-18 24-18-24z" fill="#F1DCA8" opacity=".85"/>
    <g fill="#F1DCA8">
      <circle cx="26" cy="196" r="9"/><circle cx="56" cy="210" r="9"/><circle cx="86" cy="218" r="9"/>
      <circle cx="116" cy="218" r="9"/><circle cx="146" cy="210" r="9"/><circle cx="176" cy="196" r="9"/>
    </g>
    <g fill="none" stroke="#F1DCA8" stroke-width="2" opacity=".55">
      <path d="M26 196c24 18 58 26 74 26s50-8 74-26"/>
    </g>
    <g fill="none" stroke="#F1DCA8" stroke-width="2" opacity=".4">
      <circle cx="100" cy="150" r="52"/><circle cx="100" cy="150" r="64"/>
    </g>""")

# ---- 6. طوق الحمامة: الحمامة والطوق ------------------------------------
ART["tawq-al-hamama"] = A(
    layout="bottom", pal=("#8A3A46", "#4A1620", "#F6E3D2"),
    art="""
    <g fill="#F6E3D2">
      <path d="M74 168c-16 6-26 20-24 38 14-8 26-14 40-14 26 0 44-14 44-36 0-16-12-28-28-28-16 0-28 10-32 24z"/>
      <path d="M128 128c10-4 18-2 24 6-8 6-16 8-26 6z"/>
      <path d="M96 132c-8-10-8-22 2-30 10 8 12 20 6 30z" opacity=".8"/>
    </g>
    <path d="M100 176a20 20 0 0 1 0 40 20 20 0 0 1 0-40z" fill="none" stroke="#F6E3D2" stroke-width="3" opacity=".8"/>
    <g fill="none" stroke="#F6E3D2" stroke-width="2" opacity=".45">
      <path d="M20 96c26-22 54-30 80-30s54 8 80 30"/>
      <path d="M30 110c22-18 46-24 70-24s48 6 70 24"/>
    </g>""")

# ---- 7. رسالة الغفران: سلم بين النجوم والجحيم ---------------------------
ART["risalat-al-ghufran"] = A(
    layout="bottom", pal=("#132A52", "#050D1C", "#E9D9AE"),
    art="""
    <g fill="#E9D9AE">
      <circle cx="34" cy="46" r="3"/><circle cx="72" cy="30" r="2.4"/><circle cx="150" cy="40" r="3"/>
      <circle cx="176" cy="70" r="2.2"/><circle cx="110" cy="22" r="2"/>
    </g>
    <g stroke="#E9D9AE" stroke-width="3" fill="none">
      <path d="M60 250V96M88 250V96"/>
      <path d="M60 116h28M60 146h28M60 176h28M60 206h28"/>
    </g>
    <g fill="#C4582A" opacity=".9">
      <path d="M118 250c-8-16 0-28 12-28s20 12 12 28z"/>
      <path d="M148 250c-6-12 0-22 10-22s16 10 10 22z"/>
      <path d="M174 250c-5-10 0-18 8-18s13 8 8 18z"/>
    </g>
    <path d="M0 250h200v50H0z" fill="#050D1C" opacity=".8"/>""")

# ---- 8. مقدمة ابن خلدون: القبة والقافلة ---------------------------------
ART["muqaddimat-ibn-khaldun"] = A(
    layout="bottom", pal=("#B4863F", "#6E4A17", "#241505"),
    art="""
    <g fill="#241505">
      <path d="M40 210v-56a44 44 0 0 1 88 0v56z"/>
      <path d="M40 154h88" stroke="#241505" stroke-width="3"/>
      <path d="M84 210v-34a14 14 0 0 1 28 0v34z" fill="#B4863F" opacity=".7"/>
      <circle cx="84" cy="90" r="6"/><path d="M84 84v-16"/>
      <path d="M146 210V130h14v80zM160 210V130h14v80zM146 130l7-14 7 14z"/>
    </g>
    <g fill="#241505" opacity=".9">
      <path d="M8 236c10-10 20-10 30 0 8-10 18-10 26 0h-56z"/>
      <circle cx="23" cy="222" r="7"/><circle cx="49" cy="222" r="7"/>
    </g>
    <g fill="none" stroke="#241505" stroke-width="2" opacity=".45">
      <path d="M0 262c40-14 80-14 120 0s60 12 80 0"/>
    </g>""")

# ---- 9. تاريخ الطبري: مآذن وأقواس --------------------------------------
ART["tarikh-al-tabari"] = A(
    layout="top", pal=("#1F4436", "#0B2119", "#EBDCB4"),
    art="""
    <g fill="#EBDCB4">
      <path d="M16 236v-70h26v70zM54 236v-96h20v96zM92 236v-64h24v64zM134 236v-88h20v88zM166 236v-56h18v56z"/>
      <path d="M16 166l13-16 13 16zM54 140l10-14 10 14zM92 172l12-14 12 14zM134 148l10-14 10 14zM166 180l9-12 9 12z"/>
    </g>
    <g fill="#0B2119" opacity=".55">
      <path d="M24 236v-40a6 6 0 0 1 12 0v40zM60 236v-52a7 7 0 0 1 14 0v52zM100 236v-34a6 6 0 0 1 12 0v34zM140 236v-48a7 7 0 0 1 14 0v48z"/>
    </g>
    <path d="M0 236h200v8H0z" fill="#EBDCB4" opacity=".8"/>
    <g fill="none" stroke="#EBDCB4" stroke-width="2" opacity=".4">
      <path d="M10 258h180M10 272h180"/>
    </g>""")

# ---- 10. تاريخ اليعقوبي: الأعمدة والساعة الرملية ------------------------
ART["tarikh-al-yaqubi"] = A(
    layout="band", pal=("#2B4A63", "#101F2B", "#EDE0C3"),
    art="""
    <g fill="#EDE0C3" opacity=".9">
      <path d="M24 210V92h16v118zM44 92h-24l12-16zM24 210h16v10H24z"/>
      <path d="M160 210V92h16v118zM160 92h24l-12-16zM160 210h16v10h-16z"/>
    </g>
    <g fill="none" stroke="#EDE0C3" stroke-width="2.4">
      <path d="M78 96h44l-40 54h40l-44 54h44"/>
    </g>
    <g fill="#EDE0C3" opacity=".7">
      <path d="M78 96h44v6H78zM78 204h44v6H78z"/>
    </g>
    <path d="M0 236h200v6H0z" fill="#EDE0C3" opacity=".6"/>""")

# ---- 11. معجم البلدان: خطوط الخريطة ووردة البوصلة ----------------------
ART["mujam-al-buldan"] = A(
    layout="bottom", pal=("#1D5148", "#082621", "#E7DEBE"),
    art="""
    <g fill="none" stroke="#E7DEBE" stroke-width="2" opacity=".55">
      <path d="M-10 70c40 26 60 8 96 26s52 44 120 30"/>
      <path d="M-10 104c40 26 60 8 96 26s52 44 120 30"/>
      <path d="M-10 138c40 26 60 8 96 26s52 44 120 30"/>
    </g>
    <g fill="none" stroke="#E7DEBE" stroke-width="2.6">
      <circle cx="100" cy="112" r="42"/><circle cx="100" cy="112" r="30"/>
      <path d="M100 60v104M48 112h104"/>
      <path d="M100 76l12 30-12 30-12-30z" fill="#E7DEBE" opacity=".85" stroke="none"/>
    </g>
    <g fill="#E7DEBE">
      <circle cx="42" cy="196" r="4"/><circle cx="72" cy="210" r="4"/><circle cx="128" cy="210" r="4"/>
      <circle cx="158" cy="196" r="4"/>
    </g>""")

# ---- 12. تاريخ الخلفاء: العرش والراية ----------------------------------
ART["tarikh-al-khulafa"] = A(
    layout="top", pal=("#3B2A5E", "#170F2B", "#EFDFB4"),
    art="""
    <path d="M56 214v-58h88v58z" fill="#EFDFB4" opacity=".9"/>
    <path d="M56 156l14-24h60l14 24z" fill="#EFDFB4"/>
    <path d="M100 96l6 18h-12z" fill="#EFDFB4"/>
    <g fill="#170F2B" opacity=".5">
      <path d="M76 214v-34a8 8 0 0 1 16 0v34zM108 214v-34a8 8 0 0 1 16 0v34z"/>
    </g>
    <g fill="none" stroke="#EFDFB4" stroke-width="2.4" opacity=".8">
      <path d="M40 236h120M32 248h136"/>
    </g>
    <path d="M156 96v96" stroke="#EFDFB4" stroke-width="2.4"/>
    <path d="M156 96c16 4 22 12 22 24-10-6-16-6-22-2z" fill="#EFDFB4" opacity=".85"/>""")

# ---- 13. رحلة ابن جبير: السفينة والنخيل --------------------------------
ART["rihlat-ibn-jubayr"] = A(
    layout="bottom", pal=("#1C3F5E", "#08192A", "#F0E2C0"),
    art="""
    <g fill="#F0E2C0">
      <path d="M52 178h96l-14 26H66z"/>
      <path d="M100 178V74"/>
      <path d="M100 84c18-8 34-6 44 6-14 8-30 8-44 0zM100 84c-18-8-34-6-44 6 14 8 30 8 44 0z"/>
      <path d="M100 112c12-6 22-4 30 4-10 6-20 6-30 0z"/>
    </g>
    <g fill="none" stroke="#F0E2C0" stroke-width="2.6" opacity=".8">
      <path d="M0 216c26-12 44-12 66 0s44 12 68 0 44-12 66 0"/>
      <path d="M0 236c26-12 44-12 66 0s44 12 68 0 44-12 66 0" opacity=".6"/>
      <path d="M0 256c26-12 44-12 66 0s44 12 68 0 44-12 66 0" opacity=".4"/>
    </g>
    <g fill="#F0E2C0" opacity=".9">
      <path d="M30 190c-4-16 2-26 12-30-2 12 0 22 6 30z"/>
      <path d="M168 190c-4-16 2-26 12-30-2 12 0 22 6 30z"/>
    </g>""")

# ---- 14. المنقذ من الضلال: المصباح ------------------------------------
ART["al-munqidh-min-al-dalal"] = A(
    layout="top", pal=("#0F3B3B", "#041A1A", "#F2DFA8"),
    art="""
    <g stroke="#F2DFA8" stroke-width="2.4" fill="none" opacity=".7">
      <path d="M100 60l-40-26M100 60l40-26M100 60v-34M100 60l-28 6M100 60l28 6"/>
    </g>
    <path d="M76 96h48l-6 40H82z" fill="#F2DFA8"/>
    <path d="M82 136h36l-4 14H86z" fill="#F2DFA8" opacity=".8"/>
    <circle cx="100" cy="116" r="10" fill="#041A1A"/>
    <path d="M100 150v22" stroke="#F2DFA8" stroke-width="3"/>
    <path d="M70 196h60l-8 14H78z" fill="#F2DFA8" opacity=".9"/>
    <g fill="none" stroke="#F2DFA8" stroke-width="2" opacity=".35">
      <path d="M20 236h160M20 252h160"/>
    </g>""")

# ---- 15. تهافت الفلاسفة: الميزان والنجم الساقط --------------------------
ART["tahafut-al-falasifa"] = A(
    layout="band", pal=("#3A3630", "#141210", "#E9D6A8"),
    art="""
    <g stroke="#E9D6A8" stroke-width="3" fill="none">
      <path d="M100 52v96M46 78h108"/>
      <path d="M46 78l-16 34h32zM154 78l-16 34h32z"/>
    </g>
    <g fill="#E9D6A8" opacity=".9">
      <circle cx="46" cy="118" r="9"/><circle cx="154" cy="118" r="9"/>
    </g>
    <path d="M76 200h48l-6 30H82z" fill="#E9D6A8"/>
    <path d="M100 178v22" stroke="#E9D6A8" stroke-width="3"/>
    <path d="M140 30l22 14-22 6z" fill="#E9D6A8" opacity=".7"/>""")

# ---- 16. حي بن يقظان: الجزيرة والشمس ----------------------------------
ART["hayy-ibn-yaqzan"] = A(
    layout="bottom", pal=("#2F6B6B", "#0E3333", "#F5E7C4"),
    art="""
    <circle cx="100" cy="96" r="34" fill="#F5E7C4" opacity=".85"/>
    <path d="M0 208c34-26 66-26 100 0 34 26 66 26 100 0v92H0z" fill="#0E3333" opacity=".85"/>
    <g fill="#F5E7C4">
      <path d="M96 206V132"/>
      <path d="M96 138c-16-8-28-4-34 8 12 6 24 6 34 0zM96 138c16-8 28-4 34 8-12 6-24 6-34 0zM96 160c-12-6-20-2-24 6 8 4 16 4 24 0z"/>
      <path d="M128 206c-2-12 2-20 10-22-2 8 0 16 4 22z"/>
    </g>
    <g fill="none" stroke="#F5E7C4" stroke-width="2.4" opacity=".7">
      <path d="M0 240c34-16 66-16 100 0s66 16 100 0"/>
      <path d="M0 262c34-16 66-16 100 0s66 16 100 0" opacity=".5"/>
    </g>""")

# ---- 17. رياض الصالحين: المحراب والقنديل -------------------------------
ART["riyad-al-salihin"] = A(
    layout="top", pal=("#1B4A34", "#071E14", "#EFE6BF"),
    art="""
    <path d="M40 240V126a60 60 0 0 1 120 0v114z" fill="none" stroke="#EFE6BF" stroke-width="3"/>
    <path d="M58 240V130a42 42 0 0 1 84 0v110z" fill="none" stroke="#EFE6BF" stroke-width="2" opacity=".7"/>
    <g fill="#EFE6BF">
      <path d="M92 92h16l-4 22H96z"/>
      <path d="M88 114h24l-4 16H92z"/>
      <circle cx="100" cy="140" r="5"/>
    </g>
    <g fill="none" stroke="#EFE6BF" stroke-width="2" opacity=".45">
      <path d="M0 264h200M0 278h200"/>
    </g>""")

# ---- 18. صحيح البخاري: الكتاب والسند ----------------------------------
ART["sahih-al-bukhari"] = A(
    layout="band", pal=("#204A3A", "#0A2018", "#F0E3B8"),
    art="""
    <path d="M32 196c22-12 46-12 68 0 22-12 46-12 68 0v34c-22-12-46-12-68 0-22-12-46-12-68 0z" fill="#F0E3B8"/>
    <path d="M100 196v34" stroke="#0A2018" stroke-width="2"/>
    <g fill="#F0E3B8">
      <circle cx="56" cy="86" r="6"/><circle cx="80" cy="70" r="6"/><circle cx="104" cy="62" r="6"/>
      <circle cx="128" cy="70" r="6"/><circle cx="152" cy="86" r="6"/>
    </g>
    <g fill="none" stroke="#F0E3B8" stroke-width="2" opacity=".7">
      <path d="M56 86c16-14 32-18 48-24 16 6 32 10 48 24"/>
    </g>
    <g fill="none" stroke="#F0E3B8" stroke-width="2" opacity=".4">
      <path d="M20 244h160M20 258h160"/>
    </g>""")

# ---- 19. صحيح مسلم: الكتاب والقوس --------------------------------------
ART["sahih-muslim"] = A(
    layout="top", pal=("#22355C", "#0A1226", "#E9DFC0"),
    art="""
    <g fill="none" stroke="#E9DFC0" stroke-width="3">
      <path d="M40 200c20-14 40-14 60 0 20-14 40-14 60 0"/>
      <path d="M40 200v26c20-14 40-14 60 0 20-14 40-14 60 0v-26"/>
    </g>
    <g fill="#E9DFC0">
      <circle cx="100" cy="70" r="8"/>
      <circle cx="66" cy="102" r="6"/><circle cx="134" cy="102" r="6"/>
      <circle cx="40" cy="140" r="5"/><circle cx="160" cy="140" r="5"/>
    </g>
    <g fill="none" stroke="#E9DFC0" stroke-width="2" opacity=".65">
      <path d="M100 78l-34 20M100 78l34 20M66 108l-26 28M134 108l26 28"/>
    </g>
    <path d="M0 246h200v6H0z" fill="#E9DFC0" opacity=".5"/>""")

# ---- 20. عيون الأنباء: العين والقمر -----------------------------------
ART["uyun-al-anba"] = A(
    layout="band", pal=("#3F5540", "#16210F", "#EFE6C6"),
    art="""
    <path d="M36 150c22-30 42-44 64-44s42 14 64 44c-22 30-42 44-64 44s-42-14-64-44z" fill="none" stroke="#EFE6C6" stroke-width="3"/>
    <circle cx="100" cy="150" r="18" fill="#EFE6C6"/>
    <circle cx="100" cy="150" r="7" fill="#16210F"/>
    <path d="M150 62a24 24 0 1 0 0 48 30 30 0 1 1 0-48z" fill="#EFE6C6" opacity=".9"/>
    <g fill="none" stroke="#EFE6C6" stroke-width="2" opacity=".45">
      <path d="M20 220h160M20 234h160"/>
    </g>""")

# ---- 21. تحفة النظار: الجمل والمئذنة تحت شمس المغرب --------------------
ART["tuhfat-al-nuzzar"] = A(
    layout="bottom", pal=("#B07A34", "#5A3312", "#2A1505"),
    art="""
    <circle cx="56" cy="72" r="30" fill="#F6E3B4" opacity=".9"/>
    <g fill="#2A1505">
      <path d="M120 186V96h18v90zM120 96l9-16 9 16z"/>
      <path d="M150 186v-58h14v58zM150 128l7-12 7 12z"/>
      <path d="M96 186v-34a8 8 0 0 1 16 0v34z"/>
    </g>
    <g fill="#2A1505">
      <path d="M28 190c0-12 8-18 18-18s16 6 16 18h-8l-4 10h-8l-4-10z"/>
      <circle cx="46" cy="164" r="9"/>
      <path d="M60 176c8-4 14 0 16 8" stroke="#2A1505" stroke-width="4" fill="none"/>
      <path d="M36 190v16M52 190v16" stroke="#2A1505" stroke-width="5"/>
    </g>
    <path d="M0 208h200v6H0z" fill="#2A1505" opacity=".5"/>""")

# ---- 22. مقامات الحريري: الحكّاء والجلساء ------------------------------
ART["maqamat-al-hariri"] = A(
    layout="band", pal=("#A2552F", "#4A1E0D", "#F4E2C4"),
    art="""
    <g fill="#F4E2C4">
      <path d="M100 104a16 16 0 1 1 0 32 16 16 0 0 1 0-32z"/>
      <path d="M78 190v-32a22 22 0 0 1 44 0v32z"/>
      <path d="M64 190c-2-14 4-22 12-24-2 10 0 18 4 24z" opacity=".8"/>
    </g>
    <g fill="#F4E2C4" opacity=".8">
      <circle cx="38" cy="150" r="10"/><path d="M26 190v-22a12 12 0 0 1 24 0v22z"/>
      <circle cx="162" cy="150" r="10"/><path d="M150 190v-22a12 12 0 0 1 24 0v22z"/>
      <circle cx="70" cy="162" r="8"/><path d="M60 190v-14a10 10 0 0 1 20 0v14z" opacity=".7"/>
      <circle cx="130" cy="162" r="8"/><path d="M120 190v-14a10 10 0 0 1 20 0v14z" opacity=".7"/>
    </g>
    <g fill="none" stroke="#F4E2C4" stroke-width="2" opacity=".4">
      <path d="M12 208h176M12 220h176"/>
    </g>""")

# ---- 23. فقه اللغة: شجرة الكلمات --------------------------------------
ART["fiqh-al-lugha"] = A(
    layout="top", pal=("#3C4A1E", "#161D08", "#EFE7C2"),
    art="""
    <path d="M100 214V128" stroke="#EFE7C2" stroke-width="4"/>
    <g stroke="#EFE7C2" stroke-width="3" fill="none">
      <path d="M100 150c-18-6-28-18-30-32M100 150c18-6 28-18 30-32M100 128c-12-8-18-20-18-34M100 128c12-8 18-20 18-34M100 172c-16 0-26 8-32 20M100 172c16 0 26 8 32 20"/>
    </g>
    <g fill="#EFE7C2">
      <circle cx="70" cy="116" r="7"/><circle cx="130" cy="116" r="7"/>
      <circle cx="82" cy="92" r="6"/><circle cx="118" cy="92" r="6"/>
      <circle cx="66" cy="194" r="6"/><circle cx="134" cy="194" r="6"/>
      <circle cx="100" cy="78" r="9"/>
    </g>
    <path d="M56 216h88l-8 22H64z" fill="#EFE7C2" opacity=".85"/>""")

# ---- 24. زاد المعاد: القافلة والهلال ----------------------------------
ART["zad-al-maad"] = A(
    layout="bottom", pal=("#2A5B57", "#0C2725", "#F0E4C0"),
    art="""
    <path d="M140 58a26 26 0 1 0 0 52 32 32 0 1 1 0-52z" fill="#F0E4C0" opacity=".9"/>
    <g fill="#F0E4C0">
      <circle cx="34" cy="46" r="2.6"/><circle cx="72" cy="30" r="2"/><circle cx="104" cy="48" r="2.4"/>
    </g>
    <g fill="#F0E4C0" opacity=".95">
      <path d="M40 196c0-14 10-22 22-22s20 8 20 22h-8l-4 12h-14l-4-12z"/>
      <circle cx="62" cy="166" r="10"/>
      <path d="M78 180c10-6 18 0 20 10" stroke="#F0E4C0" stroke-width="4" fill="none"/>
      <path d="M48 196v18M70 196v18" stroke="#F0E4C0" stroke-width="5"/>
      <path d="M110 196c0-10 8-16 16-16s14 6 14 16h-6l-3 10h-12l-3-10z"/>
      <path d="M116 196v18M130 196v18" stroke="#F0E4C0" stroke-width="4"/>
    </g>
    <path d="M0 226h200v5H0z" fill="#F0E4C0" opacity=".45"/>""")

# ---- 25. سنن الترمذي: الكتاب وسلسلة الرواة ----------------------------
ART["sunan-al-tirmidhi"] = A(
    layout="band", pal=("#2C3A63", "#0C132B", "#EDE2C0"),
    art="""
    <g fill="#EDE2C0">
      <circle cx="100" cy="52" r="7"/><circle cx="72" cy="80" r="6"/><circle cx="128" cy="80" r="6"/>
      <circle cx="52" cy="112" r="5"/><circle cx="148" cy="112" r="5"/>
    </g>
    <g fill="none" stroke="#EDE2C0" stroke-width="2" opacity=".7">
      <path d="M100 59l-28 15M100 59l28 15M72 86l-20 21M128 86l20 21M52 118v34M148 118v34"/>
    </g>
    <path d="M30 168h140v10H30z" fill="#EDE2C0" opacity=".9"/>
    <g fill="#EDE2C0">
      <path d="M44 178h112v26H44z" opacity=".75"/>
      <path d="M100 178v26" stroke="#0C132B" stroke-width="2"/>
    </g>
    <path d="M0 226h200v5H0z" fill="#EDE2C0" opacity=".4"/>""")
