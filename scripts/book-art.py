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

# ===== covers drawn for this shelf: the 2026-12 pass =====
ART["al-fihrist"] = A(
    layout="paper", pal=('#F2E2BE', '#CDB283', '#2B1B10'),
    art="""<defs><pattern id="alfihristgr" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".55" fill="#8B6B3A" opacity="0.34"/><circle cx="4.6" cy="4.2" r=".4" fill="#8B6B3A" opacity="0.238"/></pattern><linearGradient id="alfihrist-bg" x1="0" y1="0" x2=".2" y2="1"><stop offset="0" stop-color="#F2E2BE"/><stop offset=".55" stop-color="#E2CDA2"/><stop offset="1" stop-color="#CDB283"/></linearGradient></defs><rect width="200" height="300" fill="url(#alfihrist-bg)"/><rect width="200" height="300" fill="url(#alfihrist-gr)"/><rect x="6.5" y="6.5" width="187" height="287" fill="none" stroke="#7E3324" stroke-width="2.6"/><rect x="12" y="12" width="176" height="276" fill="none" stroke="#B08A3E" stroke-width=".9" opacity=".9"/><g stroke="#7E3324" stroke-width="1.0" fill="none" opacity="0.95"><circle cx="12.0" cy="12.0" r="2.2"/><circle cx="16.3" cy="12.0" r="1.9"/><circle cx="12.0" cy="16.3" r="1.9"/><circle cx="7.7" cy="12.0" r="1.9"/><circle cx="12.0" cy="7.7" r="1.9"/></g><g stroke="#7E3324" stroke-width="1.0" fill="none" opacity="0.95"><circle cx="188.0" cy="12.0" r="2.2"/><circle cx="192.3" cy="12.0" r="1.9"/><circle cx="188.0" cy="16.3" r="1.9"/><circle cx="183.7" cy="12.0" r="1.9"/><circle cx="188.0" cy="7.7" r="1.9"/></g><g stroke="#7E3324" stroke-width="1.0" fill="none" opacity="0.95"><circle cx="12.0" cy="288.0" r="2.2"/><circle cx="16.3" cy="288.0" r="1.9"/><circle cx="12.0" cy="292.3" r="1.9"/><circle cx="7.7" cy="288.0" r="1.9"/><circle cx="12.0" cy="283.7" r="1.9"/></g><g stroke="#7E3324" stroke-width="1.0" fill="none" opacity="0.95"><circle cx="188.0" cy="288.0" r="2.2"/><circle cx="192.3" cy="288.0" r="1.9"/><circle cx="188.0" cy="292.3" r="1.9"/><circle cx="183.7" cy="288.0" r="1.9"/><circle cx="188.0" cy="283.7" r="1.9"/></g><path d="M42 188V110c0-31 23-54 58-70 35 16 58 39 58 70v78Z" fill="#A8875C" stroke="#7E3324" stroke-width="2.2"/><path d="M49 183V112c0-28 21-49 51-64 30 15 51 36 51 64v71Z" fill="#8E6E45" opacity=".45"/><path d="M49 183V112c0-28 21-49 51-64 30 15 51 36 51 64v71Z" fill="none" stroke="#B08A3E" stroke-width=".8" opacity=".7"/><path d="M100 44v14" stroke="#7E3324" stroke-width="1.3" opacity=".85"/><path d="M91 72c0-5 4-8 9-8s9 3 9 8z" fill="#B08A3E"/><circle cx="100" cy="79" r="4.6" fill="#B08A3E"/><path d="M97 88h6l-1.5 6h-3z" fill="#4A1C12"/><path d="M48 128H152" stroke="#B08A3E" stroke-width="3.4" stroke-linecap="round"/><path d="M48 186H152" stroke="#B08A3E" stroke-width="3.4" stroke-linecap="round"/><rect x="53.0" y="86" width="8" height="42" fill="#7E3324"/><rect x="53.0" y="94" width="8" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="53.0" y="119" width="8" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="62.5" y="90" width="10" height="38" fill="#4E5A32"/><rect x="62.5" y="98" width="10" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="62.5" y="119" width="10" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="74.0" y="82" width="7" height="46" fill="#6B3A22"/><rect x="74.0" y="90" width="7" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="74.0" y="119" width="7" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="82.5" y="86" width="11" height="42" fill="#2E3A52"/><rect x="82.5" y="94" width="11" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="82.5" y="119" width="11" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="95.0" y="90" width="8" height="38" fill="#7E3324"/><rect x="95.0" y="98" width="8" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="95.0" y="119" width="8" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="104.5" y="82" width="9" height="46" fill="#3F5540"/><rect x="104.5" y="90" width="9" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="104.5" y="119" width="9" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="115.0" y="86" width="7" height="42" fill="#5E2418"/><rect x="115.0" y="94" width="7" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="115.0" y="119" width="7" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="123.5" y="90" width="10" height="38" fill="#7A6A2E"/><rect x="123.5" y="98" width="10" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="123.5" y="119" width="10" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="135.0" y="82" width="8" height="46" fill="#7E3324"/><rect x="135.0" y="90" width="8" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="135.0" y="119" width="8" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="53.0" y="140" width="10" height="46" fill="#3F5540"/><rect x="53.0" y="148" width="10" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="53.0" y="177" width="10" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="64.5" y="144" width="8" height="42" fill="#5E2418"/><rect x="64.5" y="152" width="8" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="64.5" y="177" width="8" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="74.0" y="148" width="9" height="38" fill="#7A6A2E"/><rect x="74.0" y="156" width="9" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="74.0" y="177" width="9" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="84.5" y="140" width="7" height="46" fill="#7E3324"/><rect x="84.5" y="148" width="7" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="84.5" y="177" width="7" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="93.0" y="144" width="11" height="42" fill="#4E5A32"/><rect x="93.0" y="152" width="11" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="93.0" y="177" width="11" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="105.5" y="148" width="8" height="38" fill="#6B3A22"/><rect x="105.5" y="156" width="8" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="105.5" y="177" width="8" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="115.0" y="140" width="10" height="46" fill="#2E3A52"/><rect x="115.0" y="148" width="10" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="115.0" y="177" width="10" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="126.5" y="144" width="7" height="42" fill="#7E3324"/><rect x="126.5" y="152" width="7" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="126.5" y="177" width="7" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="135.0" y="148" width="9" height="38" fill="#3F5540"/><rect x="135.0" y="156" width="9" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="135.0" y="177" width="9" height="1.4" fill="#B08A3E" opacity=".6"/><rect x="145.5" y="140" width="8" height="46" fill="#5E2418"/><rect x="145.5" y="148" width="8" height="1.8" fill="#B08A3E" opacity=".8"/><rect x="145.5" y="177" width="8" height="1.4" fill="#B08A3E" opacity=".6"/><path d="M34 194h132" stroke="#7E3324" stroke-width="1" opacity=".5"/><path d="M100 190l4.5 4.5-4.5 4.5-4.5-4.5z" fill="#7E3324"/>""")

ART["al-manazir"] = A(
    layout="plate", pal=('#20304C', '#04060C', '#FBF3DE'),
    art="""<defs><radialGradient id="almanazir-bg" cx=".28" cy=".16" r="1.05"><stop offset="0" stop-color="#20304C"/><stop offset=".5" stop-color="#0C1524"/><stop offset="1" stop-color="#04060C"/></radialGradient><linearGradient id="almanazir-ray" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F2E8CC" stop-opacity="1"/><stop offset="1" stop-color="#F2E8CC" stop-opacity=".45"/></linearGradient></defs><rect width="200" height="300" fill="url(#almanazir-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#D2A94E" stroke-width="1.1" opacity=".4"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#D2A94E" stroke-width=".7" opacity=".2"/><g stroke="#D2A94E" fill="none" opacity=".16"><path d="M26 152h148" stroke-width=".6"/><path d="M26 160h148" stroke-width=".6"/><path d="M26 168h148" stroke-width=".6"/><path d="M26 176h148" stroke-width=".6"/><path d="M26 184h148" stroke-width=".6"/><circle cx="104" cy="126" r="52" stroke-width=".8"/><circle cx="104" cy="126" r="40" stroke-width=".6"/><path d="M104 62v128M42 126h124" stroke-width=".5" stroke-dasharray="3 4"/></g><g transform="translate(2 22)"><path d="M20 84V42c0-12 10-20 22-20s22 8 22 20v42Z" fill="#F2E8CC"/><g stroke="#0A101C" stroke-width="1.5" fill="none" opacity=".9"><path d="M23 34h38"/><path d="M23 46h38"/><path d="M23 58h38"/><path d="M23 70h38"/><path d="M30 24v58"/><path d="M42 24v58"/><path d="M54 24v58"/><path d="M23 40h38M23 52h38M23 64h38" opacity=".55"/></g><path d="M20 84h44" stroke="#D2A94E" stroke-width="3"/><path d="M20 84V42c0-12 10-20 22-20s22 8 22 20v42" fill="none" stroke="#D2A94E" stroke-width="2.2"/></g><g stroke="url(#almanazir-ray)" stroke-width="2.6" opacity=".95"><path d="M32.0 52.0L124 132"/><path d="M38.0 53.2L124 132"/><path d="M44.0 54.4L124 132"/><path d="M50.0 55.6L124 132"/><path d="M56.0 56.8L124 132"/></g><g stroke="#F2E8CC" stroke-width="1.8" opacity=".7"><path d="M124 132L176 92.0"/><path d="M124 132L176 110.0"/><path d="M124 132L176 128.0"/><path d="M124 132L176 146.0"/><path d="M124 132L176 164.0"/></g><path d="M124 132L176 92L176 172Z" fill="#F2E8CC" opacity=".07"/><path d="M176 66v134" stroke="#D2A94E" stroke-width="2.6" opacity=".6"/><path d="M168 74c9 0 9 118 0 118" fill="none" stroke="#D2A94E" stroke-width="1" opacity=".28"/><circle cx="124" cy="132" r="8.5" fill="#04060C" stroke="#D2A94E" stroke-width="2"/><circle cx="124" cy="132" r="22" fill="none" stroke="#D2A94E" stroke-width=".9" stroke-dasharray="3 4" opacity=".6"/><path d="M168 104v16c0 7 3 10 8 10s8-3 8-10v-16" fill="none" stroke="#F2E8CC" stroke-width="2" opacity=".9"/><path d="M163 136h26" stroke="#D2A94E" stroke-width="1.3" opacity=".5"/><circle cx="66" cy="92" r="1.3" fill="#F2E8CC" opacity=".5"/><circle cx="88" cy="112" r="1.0" fill="#F2E8CC" opacity=".5"/><circle cx="54" cy="122" r="0.9" fill="#F2E8CC" opacity=".5"/><circle cx="100" cy="72" r="0.8" fill="#F2E8CC" opacity=".5"/>""")

ART["suwar-al-kawakib"] = A(
    layout="plate", pal=('#3C2746', '#090510', '#FBF3DE'),
    art="""<defs><linearGradient id="suwaralkawakib-bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#3C2746"/><stop offset=".5" stop-color="#1E1226"/><stop offset="1" stop-color="#090510"/></linearGradient></defs><rect width="200" height="300" fill="url(#suwaralkawakib-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#E2C274" stroke-width="1.1" opacity=".38"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#E2C274" stroke-width=".7" opacity=".18"/><circle cx="172.2" cy="182.9" r="0.4" fill="#F6EDD6" opacity="0.19"/><circle cx="67.1" cy="82.1" r="0.65" fill="#F6EDD6" opacity="0.27"/><circle cx="47.6" cy="93.7" r="0.5" fill="#F6EDD6" opacity="0.60"/><circle cx="168.3" cy="33.7" r="1.5" fill="#F6EDD6" opacity="0.51"/><circle cx="18.3" cy="126.1" r="0.8" fill="#F6EDD6" opacity="0.42"/><circle cx="24.8" cy="153.6" r="1.1" fill="#F6EDD6" opacity="0.43"/><circle cx="44.2" cy="53.2" r="1.5" fill="#F6EDD6" opacity="0.42"/><circle cx="144.2" cy="80.3" r="1.1" fill="#F6EDD6" opacity="0.37"/><circle cx="180.7" cy="116.4" r="0.8" fill="#F6EDD6" opacity="0.30"/><circle cx="97.1" cy="155.1" r="1.5" fill="#F6EDD6" opacity="0.61"/><circle cx="45.9" cy="46.6" r="0.65" fill="#F6EDD6" opacity="0.63"/><circle cx="103.4" cy="118.1" r="0.4" fill="#F6EDD6" opacity="0.25"/><circle cx="21.6" cy="63.8" r="1.1" fill="#F6EDD6" opacity="0.37"/><circle cx="115.3" cy="34.3" r="0.65" fill="#F6EDD6" opacity="0.54"/><circle cx="167.1" cy="95.5" r="0.5" fill="#F6EDD6" opacity="0.35"/><circle cx="33.2" cy="153.7" r="1.5" fill="#F6EDD6" opacity="0.71"/><circle cx="98.8" cy="73.1" r="0.5" fill="#F6EDD6" opacity="0.80"/><circle cx="115.8" cy="182.3" r="0.5" fill="#F6EDD6" opacity="0.48"/><circle cx="20.7" cy="126.7" r="0.8" fill="#F6EDD6" opacity="0.20"/><circle cx="152.6" cy="136.6" r="0.5" fill="#F6EDD6" opacity="0.72"/><circle cx="176.3" cy="110.3" r="0.8" fill="#F6EDD6" opacity="0.68"/><circle cx="73.8" cy="187.5" r="0.8" fill="#F6EDD6" opacity="0.51"/><circle cx="21.3" cy="61.8" r="1.1" fill="#F6EDD6" opacity="0.31"/><circle cx="173.7" cy="183.2" r="0.5" fill="#F6EDD6" opacity="0.24"/><circle cx="109.6" cy="130.0" r="1.5" fill="#F6EDD6" opacity="0.54"/><circle cx="153.2" cy="59.8" r="0.8" fill="#F6EDD6" opacity="0.29"/><circle cx="17.0" cy="149.9" r="1.5" fill="#F6EDD6" opacity="0.78"/><circle cx="153.3" cy="173.4" r="1.5" fill="#F6EDD6" opacity="0.72"/><circle cx="26.8" cy="185.0" r="1.5" fill="#F6EDD6" opacity="0.68"/><circle cx="107.8" cy="90.2" r="0.65" fill="#F6EDD6" opacity="0.70"/><circle cx="109.7" cy="112.3" r="0.65" fill="#F6EDD6" opacity="0.25"/><circle cx="122.3" cy="73.9" r="1.1" fill="#F6EDD6" opacity="0.67"/><circle cx="88.2" cy="44.3" r="1.5" fill="#F6EDD6" opacity="0.23"/><circle cx="110.5" cy="110.9" r="0.5" fill="#F6EDD6" opacity="0.77"/><circle cx="177.8" cy="156.5" r="1.5" fill="#F6EDD6" opacity="0.36"/><circle cx="72.5" cy="19.2" r="0.5" fill="#F6EDD6" opacity="0.68"/><circle cx="83.3" cy="155.5" r="0.4" fill="#F6EDD6" opacity="0.30"/><circle cx="91.4" cy="89.8" r="0.4" fill="#F6EDD6" opacity="0.46"/><circle cx="62.1" cy="120.7" r="1.1" fill="#F6EDD6" opacity="0.66"/><circle cx="45.2" cy="109.2" r="0.65" fill="#F6EDD6" opacity="0.78"/><circle cx="29.7" cy="170.2" r="0.8" fill="#F6EDD6" opacity="0.43"/><circle cx="18.0" cy="95.9" r="0.8" fill="#F6EDD6" opacity="0.38"/><circle cx="69.3" cy="76.8" r="0.65" fill="#F6EDD6" opacity="0.36"/><circle cx="173.1" cy="43.4" r="0.4" fill="#F6EDD6" opacity="0.46"/><circle cx="153.8" cy="99.6" r="1.1" fill="#F6EDD6" opacity="0.77"/><circle cx="106.6" cy="137.3" r="0.8" fill="#F6EDD6" opacity="0.33"/><circle cx="59.9" cy="165.9" r="1.1" fill="#F6EDD6" opacity="0.43"/><circle cx="120.5" cy="190.2" r="0.65" fill="#F6EDD6" opacity="0.56"/><circle cx="90.2" cy="166.9" r="0.65" fill="#F6EDD6" opacity="0.70"/><circle cx="33.9" cy="149.9" r="1.1" fill="#F6EDD6" opacity="0.60"/><circle cx="22.3" cy="157.9" r="0.65" fill="#F6EDD6" opacity="0.31"/><circle cx="111.1" cy="125.1" r="0.4" fill="#F6EDD6" opacity="0.30"/><circle cx="101.5" cy="123.1" r="0.65" fill="#F6EDD6" opacity="0.38"/><circle cx="28.3" cy="177.0" r="1.5" fill="#F6EDD6" opacity="0.59"/><circle cx="22.0" cy="36.3" r="1.5" fill="#F6EDD6" opacity="0.30"/><circle cx="18.2" cy="123.1" r="0.5" fill="#F6EDD6" opacity="0.80"/><circle cx="65.1" cy="173.7" r="0.65" fill="#F6EDD6" opacity="0.56"/><circle cx="146.0" cy="160.4" r="1.1" fill="#F6EDD6" opacity="0.69"/><circle cx="32.4" cy="20.2" r="0.65" fill="#F6EDD6" opacity="0.24"/><circle cx="160.7" cy="51.5" r="0.8" fill="#F6EDD6" opacity="0.84"/><circle cx="143.8" cy="54.4" r="1.1" fill="#F6EDD6" opacity="0.76"/><circle cx="89.1" cy="79.1" r="1.5" fill="#F6EDD6" opacity="0.33"/><circle cx="110.4" cy="146.2" r="0.8" fill="#F6EDD6" opacity="0.77"/><circle cx="181.8" cy="188.9" r="0.5" fill="#F6EDD6" opacity="0.42"/><circle cx="181.9" cy="69.9" r="0.4" fill="#F6EDD6" opacity="0.51"/><circle cx="74.5" cy="52.2" r="1.5" fill="#F6EDD6" opacity="0.54"/><circle cx="50.8" cy="87.0" r="0.4" fill="#F6EDD6" opacity="0.21"/><circle cx="140.1" cy="98.6" r="0.5" fill="#F6EDD6" opacity="0.57"/><circle cx="85.4" cy="58.5" r="0.65" fill="#F6EDD6" opacity="0.20"/><circle cx="65.4" cy="159.9" r="0.8" fill="#F6EDD6" opacity="0.73"/><circle cx="112.9" cy="186.3" r="1.1" fill="#F6EDD6" opacity="0.78"/><circle cx="122.3" cy="159.0" r="0.5" fill="#F6EDD6" opacity="0.80"/><circle cx="181.8" cy="132.0" r="0.8" fill="#F6EDD6" opacity="0.84"/><circle cx="92.6" cy="15.6" r="1.5" fill="#F6EDD6" opacity="0.44"/><circle cx="24.7" cy="21.0" r="0.8" fill="#F6EDD6" opacity="0.41"/><circle cx="175.3" cy="133.9" r="1.5" fill="#F6EDD6" opacity="0.77"/><circle cx="137.3" cy="40.4" r="0.4" fill="#F6EDD6" opacity="0.68"/><circle cx="153.0" cy="97.2" r="0.4" fill="#F6EDD6" opacity="0.80"/><path d="M18 176C64 132 132 92 184 62" fill="none" stroke="#E2C274" stroke-width=".8" stroke-dasharray="1 6" opacity=".45"/><circle cx="18.0" cy="176.0" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="33.1" cy="170.7" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="48.2" cy="165.0" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="63.3" cy="158.5" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="78.4" cy="150.9" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="93.5" cy="142.0" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="108.5" cy="131.6" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="123.6" cy="119.8" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="138.7" cy="106.7" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="153.8" cy="92.5" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="168.9" cy="77.4" r="1.7" fill="#E2C274" opacity=".75"/><circle cx="184.0" cy="62.0" r="1.7" fill="#E2C274" opacity=".75"/><path d="M150.0 52.0 L162.0 58.0 L158.0 68.0 L144.0 66.0 L136.0 74.0 L126.0 70.0 L118.0 78.0 L128.0 84.0 L140.0 80.0 L150.0 84.0" fill="none" stroke="#E2C274" stroke-width="1.1" opacity=".8"/><circle cx="150.0" cy="52.0" r="2.4" fill="#F6EDD6"/><circle cx="162.0" cy="58.0" r="2.4" fill="#F6EDD6"/><circle cx="158.0" cy="68.0" r="2.4" fill="#F6EDD6"/><circle cx="144.0" cy="66.0" r="2.4" fill="#F6EDD6"/><circle cx="136.0" cy="74.0" r="2.4" fill="#F6EDD6"/><circle cx="126.0" cy="70.0" r="2.4" fill="#F6EDD6"/><circle cx="118.0" cy="78.0" r="2.4" fill="#F6EDD6"/><circle cx="128.0" cy="84.0" r="2.4" fill="#F6EDD6"/><circle cx="140.0" cy="80.0" r="2.4" fill="#F6EDD6"/><circle cx="150.0" cy="84.0" r="2.4" fill="#F6EDD6"/><path d="M44.0 150.0 L56.0 158.0 L70.0 156.0 L80.0 164.0 L76.0 176.0 L64.0 180.0 L54.0 174.0 L48.0 164.0" fill="none" stroke="#E2C274" stroke-width="1.1" opacity=".8"/><circle cx="44.0" cy="150.0" r="2.3" fill="#F6EDD6"/><circle cx="56.0" cy="158.0" r="2.3" fill="#F6EDD6"/><circle cx="70.0" cy="156.0" r="2.3" fill="#F6EDD6"/><circle cx="80.0" cy="164.0" r="2.3" fill="#F6EDD6"/><circle cx="76.0" cy="176.0" r="2.3" fill="#F6EDD6"/><circle cx="64.0" cy="180.0" r="2.3" fill="#F6EDD6"/><circle cx="54.0" cy="174.0" r="2.3" fill="#F6EDD6"/><circle cx="48.0" cy="164.0" r="2.3" fill="#F6EDD6"/><path d="M80 164l10-8M76 176l12 4" stroke="#E2C274" stroke-width="1" opacity=".6"/><path d="M34.0 40.0 L52.0 46.0 L68.0 42.0 L84.0 52.0 L100.0 48.0 L112.0 58.0 L98.0 66.0 L80.0 60.0" fill="none" stroke="#E2C274" stroke-width="1.1" opacity=".7"/><circle cx="34.0" cy="40.0" r="2.1" fill="#F6EDD6" opacity=".9"/><circle cx="52.0" cy="46.0" r="2.1" fill="#F6EDD6" opacity=".9"/><circle cx="68.0" cy="42.0" r="2.1" fill="#F6EDD6" opacity=".9"/><circle cx="84.0" cy="52.0" r="2.1" fill="#F6EDD6" opacity=".9"/><circle cx="100.0" cy="48.0" r="2.1" fill="#F6EDD6" opacity=".9"/><circle cx="112.0" cy="58.0" r="2.1" fill="#F6EDD6" opacity=".9"/><circle cx="98.0" cy="66.0" r="2.1" fill="#F6EDD6" opacity=".9"/><circle cx="80.0" cy="60.0" r="2.1" fill="#F6EDD6" opacity=".9"/><path d="M162 128a13 13 0 1 0 10 22 15 15 0 1 1-10-22z" fill="#F6EDD6" opacity=".5"/>""")

ART["ahsan-al-taqasim"] = A(
    layout="plate", pal=('#7E4826', '#210E05', '#FBF3DE'),
    art="""<defs><radialGradient id="ahsanaltaqasim-bg" cx=".5" cy=".3" r=".95"><stop offset="0" stop-color="#7E4826"/><stop offset=".58" stop-color="#4A2410"/><stop offset="1" stop-color="#210E05"/></radialGradient></defs><rect width="200" height="300" fill="url(#ahsanaltaqasim-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#DCA954" stroke-width="1.1" opacity=".4"/><path d="M166.0 102.0 L156.7 107.6 L164.7 114.9 L154.5 118.5 L161.0 127.3 L150.3 128.9 L154.9 138.7 L144.1 138.2 L146.7 148.7 L136.2 146.1 L136.7 156.9 L126.9 152.3 L125.3 163.0 L116.5 156.5 L112.9 166.7 L105.6 158.7 L100.0 168.0 L94.4 158.7 L87.1 166.7 L83.5 156.5 L74.7 163.0 L73.1 152.3 L63.3 156.9 L63.8 146.1 L53.3 148.7 L55.9 138.2 L45.1 138.7 L49.7 128.9 L39.0 127.3 L45.5 118.5 L35.3 114.9 L43.3 107.6 L34.0 102.0 L43.3 96.4 L35.3 89.1 L45.5 85.5 L39.0 76.7 L49.7 75.1 L45.1 65.3 L55.9 65.8 L53.3 55.3 L63.8 57.9 L63.3 47.1 L73.1 51.7 L74.7 41.0 L83.5 47.5 L87.1 37.3 L94.4 45.3 L100.0 36.0 L105.6 45.3 L112.9 37.3 L116.5 47.5 L125.3 41.0 L126.9 51.7 L136.7 47.1 L136.2 57.9 L146.7 55.3 L144.1 65.8 L154.9 65.3 L150.3 75.1 L161.0 76.7 L154.5 85.5 L164.7 89.1 L156.7 96.4 L166.0 102.0 L156.7 107.6Z" fill="none" stroke="#DCA954" stroke-width="1.2" opacity=".8"/><circle cx="100" cy="102" r="58" fill="#8E5228" stroke="#DCA954" stroke-width="2.2"/><circle cx="100" cy="102" r="46" fill="#31150A" stroke="#DCA954" stroke-width="1.3"/><g fill="none" stroke="#F3E4C4" stroke-width="1" opacity=".45"><circle cx="100" cy="102" r="42"/><circle cx="100" cy="102" r="39"/></g><circle cx="100" cy="102" r="36" fill="#8E5228" stroke="#DCA954" stroke-width="1.2"/><g stroke="#F3E4C4" stroke-width="1" opacity=".65"><path d="M100 102L131.9 113.7"/><path d="M100 102L114.3 132.8"/><path d="M100 102L88.3 133.9"/><path d="M100 102L69.2 116.3"/><path d="M100 102L68.1 90.3"/><path d="M100 102L85.7 71.2"/><path d="M100 102L111.7 70.1"/><path d="M100 102L130.8 87.7"/></g><circle cx="118.2" cy="114.4" r="2.8" fill="#F3E4C4" opacity=".95"/><circle cx="98.3" cy="123.9" r="2.8" fill="#F3E4C4" opacity=".95"/><circle cx="80.2" cy="111.5" r="2.8" fill="#F3E4C4" opacity=".95"/><circle cx="81.8" cy="89.6" r="2.8" fill="#F3E4C4" opacity=".95"/><circle cx="101.7" cy="80.1" r="2.8" fill="#F3E4C4" opacity=".95"/><circle cx="119.8" cy="92.5" r="2.8" fill="#F3E4C4" opacity=".95"/><g transform="rotate(45 100 102)"><rect x="94" y="96" width="12" height="12" fill="none" stroke="#F3E4C4" stroke-width="1.5"/></g><circle cx="100" cy="102" r="2.6" fill="#DCA954"/><path d="M127.4 136.5q4-3 8 0" fill="none" stroke="#F3E4C4" stroke-width="1" opacity=".6"/><path d="M68.1 71.7q4-3 8 0" fill="none" stroke="#F3E4C4" stroke-width="1" opacity=".6"/>""")

ART["ilm-al-milaha"] = A(
    layout="plate", pal=('#4C5C2A', '#0F1304', '#FBF3DE'),
    art="""<defs><linearGradient id="ilmalmilaha-bg" x1=".3" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#4C5C2A"/><stop offset=".55" stop-color="#2B3513"/><stop offset="1" stop-color="#0F1304"/></linearGradient></defs><rect width="200" height="300" fill="url(#ilmalmilaha-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#C9B45E" stroke-width="1.1" opacity=".35"/><g transform="translate(0 -26)"><g stroke="#C9B45E" stroke-width="1.1" opacity=".5"><path d="M22 172h156"/><path d="M22 180h156"/><path d="M22 188h156"/></g><g stroke="#52705A" stroke-width="1.3" opacity=".55"><path d="M22 176h156M22 184h156"/></g><g stroke="#F1E8C2" stroke-width="1.1" opacity=".7"><path d="M28 172l2-4 2 4M28 180l2-4 2 4M28 188l2-4 2 4"/><path d="M37 172l2-4 2 4M37 180l2-4 2 4M37 188l2-4 2 4"/><path d="M46 172l2-4 2 4M46 180l2-4 2 4M46 188l2-4 2 4"/><path d="M55 172l2-4 2 4M55 180l2-4 2 4M55 188l2-4 2 4"/><path d="M64 172l2-4 2 4M64 180l2-4 2 4M64 188l2-4 2 4"/><path d="M73 172l2-4 2 4M73 180l2-4 2 4M73 188l2-4 2 4"/><path d="M82 172l2-4 2 4M82 180l2-4 2 4M82 188l2-4 2 4"/><path d="M91 172l2-4 2 4M91 180l2-4 2 4M91 188l2-4 2 4"/><path d="M100 172l2-4 2 4M100 180l2-4 2 4M100 188l2-4 2 4"/><path d="M109 172l2-4 2 4M109 180l2-4 2 4M109 188l2-4 2 4"/><path d="M118 172l2-4 2 4M118 180l2-4 2 4M118 188l2-4 2 4"/><path d="M127 172l2-4 2 4M127 180l2-4 2 4M127 188l2-4 2 4"/><path d="M136 172l2-4 2 4M136 180l2-4 2 4M136 188l2-4 2 4"/><path d="M145 172l2-4 2 4M145 180l2-4 2 4M145 188l2-4 2 4"/><path d="M154 172l2-4 2 4M154 180l2-4 2 4M154 188l2-4 2 4"/><path d="M163 172l2-4 2 4M163 180l2-4 2 4M163 188l2-4 2 4"/><path d="M172 172l2-4 2 4M172 180l2-4 2 4M172 188l2-4 2 4"/></g><g opacity="1"><path d="M60 196V118" stroke="#C9B45E" stroke-width="5.2" stroke-linecap="round"/><g stroke="#22300C" stroke-width="1" opacity=".45"><path d="M57 184l3.0-3 3.0 3z"/><path d="M57 173l3.0-3 3.0 3z"/><path d="M57 162l3.0-3 3.0 3z"/><path d="M57 151l3.0-3 3.0 3z"/><path d="M57 140l3.0-3 3.0 3z"/><path d="M57 129l3.0-3 3.0 3z"/></g><path d="M60.0 118.0Q43.0 103.9 22.4 116.3Q39.4 113.6 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q41.2 108.8 22.4 116.3" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q47.8 95.1 28.0 98.7Q40.3 102.3 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q44.0 98.7 28.0 98.7" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q56.7 90.8 43.6 87.3Q46.9 94.3 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q51.8 92.6 43.6 87.3" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q66.0 93.6 61.5 87.2Q55.6 93.2 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q60.8 93.4 61.5 87.2" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q74.5 95.3 79.5 88.5Q65.0 91.1 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q69.8 93.2 79.5 88.5" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q80.6 103.7 94.2 101.0Q73.6 96.0 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q77.1 99.8 94.2 101.0" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q80.6 114.4 98.0 117.6Q77.4 104.5 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q79.0 109.4 98.0 117.6" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q43.4 109.6 26.1 125.8Q42.7 120.0 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q43.0 114.8 26.1 125.8" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M60.0 118.0Q77.2 120.6 94.0 127.0Q76.8 110.2 60.0 118.0Z" fill="#C9B45E" opacity="0.95"/><path d="M60.0 118.0Q77.0 115.4 94.0 127.0" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><g fill="#F1E8C2"><circle cx="56" cy="130" r="2.6"/><circle cx="66" cy="133" r="2.2"/></g></g><g opacity="0.7"><path d="M150 196V147" stroke="#C9B45E" stroke-width="3.2" stroke-linecap="round"/><g stroke="#22300C" stroke-width="1" opacity=".45"><path d="M147 184l3.0-3 3.0 3z"/><path d="M147 177l3.0-3 3.0 3z"/><path d="M147 170l3.0-3 3.0 3z"/><path d="M147 163l3.0-3 3.0 3z"/><path d="M147 156l3.0-3 3.0 3z"/><path d="M147 149l3.0-3 3.0 3z"/></g><path d="M150.0 147.6Q139.5 138.9 126.7 146.6Q137.2 144.9 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q138.3 141.9 126.7 146.6" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q142.4 133.4 130.2 135.7Q137.8 137.9 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q140.1 135.7 130.2 135.7" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q147.9 130.8 139.8 128.6Q141.9 133.0 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q144.9 131.9 139.8 128.6" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q153.7 132.5 151.0 128.6Q147.3 132.3 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q150.5 132.4 151.0 128.6" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q159.0 133.6 162.1 129.4Q153.1 130.9 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q156.1 132.3 162.1 129.4" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q162.8 138.8 171.2 137.1Q158.4 134.0 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q160.6 136.4 171.2 137.1" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q162.8 145.4 173.6 147.4Q160.8 139.3 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q161.8 142.3 173.6 147.4" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q139.7 142.4 129.0 152.5Q139.3 148.9 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q139.5 145.6 129.0 152.5" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><path d="M150.0 147.6Q160.6 149.2 171.1 153.2Q160.4 142.8 150.0 147.6Z" fill="#C9B45E" opacity="0.95"/><path d="M150.0 147.6Q160.5 146.0 171.1 153.2" fill="none" stroke="#22300C" stroke-width=".8" opacity=".45"/><g fill="#F1E8C2"><circle cx="146" cy="155" r="2.6"/><circle cx="156" cy="156" r="2.2"/></g></g><path d="M16 196h168" stroke="#C9B45E" stroke-width="1.6" opacity=".55"/><g stroke="#C9B45E" stroke-width="1" opacity=".4"><path d="M24 196v6M28 190v-4"/><path d="M35 196v6M39 190v-4"/><path d="M46 196v6M50 190v-4"/><path d="M57 196v6M61 190v-4"/><path d="M68 196v6M72 190v-4"/><path d="M79 196v6M83 190v-4"/><path d="M120 196v6M124 190v-4"/><path d="M131 196v6M135 190v-4"/><path d="M142 196v6M146 190v-4"/><path d="M153 196v6M157 190v-4"/><path d="M164 196v6M168 190v-4"/><path d="M175 196v6M179 190v-4"/></g></g>""")

ART["nuzhat-al-mushtaq"] = A(
    layout="plate", pal=('#1D5A64', '#04171A', '#FBF3DE'),
    art="""<defs><linearGradient id="nuzhatalmushtaq-bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#1D5A64"/><stop offset=".55" stop-color="#0C3238"/><stop offset="1" stop-color="#04171A"/></linearGradient></defs><rect width="200" height="300" fill="url(#nuzhatalmushtaq-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#D9B96A" stroke-width="1.1" opacity="0.36"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#D9B96A" stroke-width=".7" opacity="0.198"/><g transform="translate(0 -18)"><path d="M74 196A26 26 0 0 1 126 196" fill="none" stroke="#D9B96A" stroke-width="1.5" opacity="0.85"/><path d="M63 196A37 37 0 0 1 137 196" fill="none" stroke="#D9B96A" stroke-width="0.9" opacity="0.5"/><path d="M52 196A48 48 0 0 1 148 196" fill="none" stroke="#D9B96A" stroke-width="1.5" opacity="0.85"/><path d="M41 196A59 59 0 0 1 159 196" fill="none" stroke="#D9B96A" stroke-width="0.9" opacity="0.5"/><path d="M30 196A70 70 0 0 1 170 196" fill="none" stroke="#D9B96A" stroke-width="1.5" opacity="0.85"/><path d="M19 196A81 81 0 0 1 181 196" fill="none" stroke="#D9B96A" stroke-width="0.9" opacity="0.5"/><path d="M8 196A92 92 0 0 1 192 196" fill="none" stroke="#D9B96A" stroke-width="1.5" opacity="0.85"/><path d="M66.7 174.8l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M97.0 159.0l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M127.3 174.8l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M48.7 162.2l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M97.0 137.0l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M145.3 162.2l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M30.6 149.5l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M97.0 115.0l3-5 3 5z" fill="#D9B96A" opacity=".55"/><path d="M163.4 149.5l3-5 3 5z" fill="#D9B96A" opacity=".55"/><circle cx="100" cy="196" r="13" fill="#F2E8CB" opacity=".9"/><circle cx="100" cy="196" r="20" fill="none" stroke="#F2E8CB" stroke-width="1" opacity=".45"/><path d="M40 186h34l-6 8H46z" fill="#D9B96A" opacity=".9"/><path d="M57 186v-14l12 14z" fill="#D9B96A" opacity=".8"/><path d="M18 196h164" stroke="#D9B96A" stroke-width="1.6" opacity=".6"/><g stroke="#F2E8CB" stroke-width="1" opacity=".35"><path d="M24 204q14-4 28 0t28 0 28 0 28 0 28 0"/><path d="M24 212q14-4 28 0t28 0 28 0 28 0 28 0"/><path d="M24 220q14-4 28 0t28 0 28 0 28 0 28 0"/></g></g>""")

ART["talkhis-al-ibriz"] = A(
    layout="plate", pal=('#5E2130', '#15060A', '#FBF3DE'),
    art="""<defs><linearGradient id="talkhisalibriz-bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#5E2130"/><stop offset=".55" stop-color="#33101A"/><stop offset="1" stop-color="#15060A"/></linearGradient></defs><rect width="200" height="300" fill="url(#talkhisalibriz-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#D8A96A" stroke-width="1.1" opacity="0.36"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#D8A96A" stroke-width=".7" opacity="0.198"/><g transform="translate(0 -14)"><path d="M150 46a13 13 0 1 0 9 22 15 15 0 1 1-9-22z" fill="#F4E7CE" opacity=".5"/><circle cx="46" cy="40" r="1.4" fill="#F4E7CE" opacity=".6"/><circle cx="70" cy="28" r="1.1" fill="#F4E7CE" opacity=".6"/><circle cx="100" cy="44" r="1.2" fill="#F4E7CE" opacity=".6"/><circle cx="128" cy="26" r="1.0" fill="#F4E7CE" opacity=".6"/><g fill="#D8A96A" opacity=".75"><path d="M14 168h58v-6H14z"/><path d="M26 162v-16h4v16zM24 146l4-8 4 8z"/><path d="M40 162c0-10 6-16 12-16s12 6 12 12v4z"/><path d="M58 162v-24h3v24zM56 138l3.5-9 3.5 9z"/></g><g fill="#D8A96A" opacity=".8"><path d="M128 168h58v-6h-58z"/><path d="M150 162v-34h5v34zM147 128l5.5-9 5.5 9z"/><path d="M162 162c0-12 7-18 13-18s11 6 11 12v6z"/></g><g stroke="#F4E7CE" stroke-width="1" opacity=".4"><path d="M18 176q12-4 24 0t24 0 24 0 24 0 24 0 24 0"/><path d="M18 184q12-4 24 0t24 0 24 0 24 0 24 0 24 0"/><path d="M18 192q12-4 24 0t24 0 24 0 24 0 24 0 24 0"/></g><path d="M74 168h52l-8 12H82z" fill="#F4E7CE"/><path d="M86 168v-10h4v10zM104 168v-10h4v10z" fill="#F4E7CE"/><path d="M100 158v-30" stroke="#F4E7CE" stroke-width="2"/><path d="M100 130l16 10-16 10z" fill="#F4E7CE" opacity=".85"/><circle cx="88" cy="174" r="5" fill="none" stroke="#D8A96A" stroke-width="1.4" opacity=".7"/><circle cx="112" cy="174" r="5" fill="none" stroke="#D8A96A" stroke-width="1.4" opacity=".7"/><path d="M60 190q40-6 80 0" fill="none" stroke="#F4E7CE" stroke-width="1.2" opacity=".5"/></g>""")

ART["risalat-ibn-fadlan"] = A(
    layout="plate", pal=('#2A3A4E', '#080C12', '#FBF3DE'),
    art="""<defs><linearGradient id="risalatibnfadlan-bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#2A3A4E"/><stop offset=".5" stop-color="#16202C"/><stop offset="1" stop-color="#080C12"/></linearGradient></defs><rect width="200" height="300" fill="url(#risalatibnfadlan-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#C9B98A" stroke-width="1.1" opacity="0.36"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#C9B98A" stroke-width=".7" opacity="0.198"/><g fill="none" stroke="#EDE6D0" stroke-width="1.4" opacity=".55"><path d="M18 38q30-16 60 0t60 0 44-4"/><path d="M18 50q30-16 60 0t60 0 44-4"/><path d="M18 62q30-16 60 0t60 0 44-4"/></g><circle cx="30" cy="90" r="1.2" fill="#EDE6D0" opacity=".65"/><circle cx="62" cy="78" r="1.0" fill="#EDE6D0" opacity=".65"/><circle cx="140" cy="86" r="1.3" fill="#EDE6D0" opacity=".65"/><circle cx="168" cy="70" r="0.9" fill="#EDE6D0" opacity=".65"/><circle cx="104" cy="66" r="1.0" fill="#EDE6D0" opacity=".65"/><path d="M0 158q25-7 50 0t50 0 50 0 50 0v142H0z" fill="#0B1420" opacity=".5"/><g stroke="#EDE6D0" stroke-width="1" opacity=".4"><path d="M20 160q14-4 28 0t28 0 28 0 28 0 28 0"/><path d="M20 172q14-4 28 0t28 0 28 0 28 0 28 0"/><path d="M20 184q14-4 28 0t28 0 28 0 28 0 28 0"/><path d="M20 194q14-4 28 0t28 0 28 0 28 0 28 0"/></g><path d="M66 168h68l-10 12H76z" fill="#C9B98A"/><path d="M100 168v-34" stroke="#C9B98A" stroke-width="2"/><path d="M86 134h28v26H86z" fill="#C9B98A" opacity=".8"/><path d="M82 132h36" stroke="#C9B98A" stroke-width="2"/><g stroke="#C9B98A" stroke-width="1.2" opacity=".8"><path d="M80 180l-6 10"/><path d="M90 180l-6 10"/><path d="M110 180l-6 10"/><path d="M120 180l-6 10"/></g><path d="M28 152c0-13 10-22 22-22s22 9 22 22z" fill="#C9B98A" opacity=".85"/><path d="M50 130v-7" stroke="#C9B98A" stroke-width="1.4"/><circle cx="50" cy="122" r="2.4" fill="none" stroke="#C9B98A" stroke-width="1.2"/><path d="M44 152v-9a6 6 0 0 1 12 0v9z" fill="#16202C" opacity=".8"/><path d="M18 152h60" stroke="#C9B98A" stroke-width="1.2" opacity=".5"/>""")

ART["sharh-tashrih-al-qanun"] = A(
    layout="plate", pal=('#17514B', '#04110F', '#FBF3DE'),
    art="""<defs><linearGradient id="sharhtashrihalqanun-bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#17514B"/><stop offset=".55" stop-color="#0A2A27"/><stop offset="1" stop-color="#04110F"/></linearGradient></defs><rect width="200" height="300" fill="url(#sharhtashrihalqanun-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#C9A25E" stroke-width="1.1" opacity="0.36"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#C9A25E" stroke-width=".7" opacity="0.198"/><circle cx="100" cy="52" r="17" fill="none" stroke="#C9A25E" stroke-width="1.8"/><path d="M92 68h16v8c14 4 24 14 26 28v40H66V104c2-14 12-24 26-28z" fill="none" stroke="#C9A25E" stroke-width="1.8"/><g fill="none" stroke="#C9A25E" stroke-width="1" opacity=".45"><path d="M74 96q26-10 52 0"/><path d="M74 107q26-10 52 0"/><path d="M74 118q26-10 52 0"/><path d="M74 129q26-10 52 0"/></g><path d="M100 108c-8-8-20-4-20 8 0 12 12 20 20 28 8-8 20-16 20-28 0-12-12-16-20-8z" fill="#B4553C" fill-opacity=".22" stroke="#B4553C" stroke-width="1.8"/><path d="M78 112c-10 4-12 18-6 30 4 8 10 12 16 12" fill="none" stroke="#C9A25E" stroke-width="1.4" opacity=".7"/><path d="M122 112c10 4 12 18 6 30-4 8-10 12-16 12" fill="none" stroke="#C9A25E" stroke-width="1.4" opacity=".7"/><g fill="none" stroke="#F2E7CB" stroke-width="1.2" opacity=".8"><path d="M100 108c0-12-8-18-8-26M100 108c0-12 8-18 8-26M94 124c-8 2-12 8-14 14M106 124c8 2 12 8 14 14"/></g><circle cx="100" cy="52" r="5" fill="none" stroke="#F2E7CB" stroke-width="1.2" opacity=".7"/><path d="M60 176h80" stroke="#C9A25E" stroke-width="1" opacity=".4"/>""")

ART["miftah-al-hisab"] = A(
    layout="paper", pal=('#F3E6C8', '#CFB98F', '#2B1B10'),
    art="""<defs><pattern id="miftahalhisabgr" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".55" fill="#8B6B3A" opacity="0.34"/><circle cx="4.6" cy="4.2" r=".4" fill="#8B6B3A" opacity="0.238"/></pattern><linearGradient id="miftahalhisab-bg" x1="0" y1="0" x2=".2" y2="1"><stop offset="0" stop-color="#F3E6C8"/><stop offset=".55" stop-color="#E4D0A8"/><stop offset="1" stop-color="#CFB98F"/></linearGradient></defs><rect width="200" height="300" fill="url(#miftahalhisab-bg)"/><rect width="200" height="300" fill="url(#miftahalhisab-gr)"/><rect x="6.5" y="6.5" width="187" height="287" fill="none" stroke="#7E3324" stroke-width="2.4"/><rect x="12" y="12" width="176" height="276" fill="none" stroke="#A9803A" stroke-width=".9" opacity=".9"/><g fill="none" stroke="#7E3324" stroke-width=".7" opacity=".45"><circle cx="100" cy="104" r="54"/><circle cx="100" cy="104" r="38"/><path d="M46 104h108M100 50v108"/><path d="M62 66l76 76M138 66l-76 76"/><path d="M46 50h108v108H46z"/></g><g stroke="#7E3324" fill="none"><circle cx="100" cy="66" r="15" stroke-width="3.4"/><circle cx="100" cy="66" r="7" stroke-width="2.2"/><path d="M100 81v62" stroke-width="3.4"/><path d="M100 118h16v7h-16M100 130h12v7h-12" stroke-width="2.6"/></g><g fill="#A9803A"><circle cx="100" cy="66" r="3"/></g><path d="M34 194h132" stroke="#7E3324" stroke-width="1" opacity=".5"/><path d="M100 190l4.5 4.5-4.5 4.5-4.5-4.5z" fill="#7E3324"/>""")

ART["ajaib-al-makhluqat"] = A(
    layout="plate", pal=('#6B5326', '#171005', '#FBF3DE'),
    art="""<defs><linearGradient id="ajaibalmakhluqat-bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#6B5326"/><stop offset=".55" stop-color="#3B2C11"/><stop offset="1" stop-color="#171005"/></linearGradient></defs><rect width="200" height="300" fill="url(#ajaibalmakhluqat-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#D9B569" stroke-width="1.1" opacity="0.36"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#D9B569" stroke-width=".7" opacity="0.198"/><g transform="translate(0 -16)"><circle cx="36" cy="32" r="1.2" fill="#F3E9CB" opacity=".55"/><circle cx="72" cy="26" r="1.0" fill="#F3E9CB" opacity=".55"/><circle cx="150" cy="30" r="1.3" fill="#F3E9CB" opacity=".55"/><circle cx="176" cy="52" r="0.9" fill="#F3E9CB" opacity=".55"/><circle cx="110" cy="24" r="1.0" fill="#F3E9CB" opacity=".55"/><path d="M112 70c-10 0-18 6-20 14 8-2 14-2 20 2 6-4 12-4 20-2-2-8-10-14-20-14z" fill="#D9B569" opacity=".9"/><path d="M112 70c-2-6 0-10 4-12 4 3 5 7 4 12z" fill="#D9B569"/><path d="M112 86l-10 14 12-4 12 4-10-14z" fill="#D9B569" opacity=".75"/><circle cx="116" cy="70" r="1.8" fill="#F3E9CB"/><path d="M18 150h164v44H18z" fill="#2A1E08" opacity=".5"/><g stroke="#F3E9CB" stroke-width="1" opacity=".4"><path d="M20 158q14-4 28 0t28 0 28 0 28 0 28 0"/><path d="M20 170q14-4 28 0t28 0 28 0 28 0 28 0"/><path d="M20 182q14-4 28 0t28 0 28 0 28 0 28 0"/></g><path d="M56 160c0-12 16-20 34-20s34 8 34 20-16 20-34 20-34-8-34-20z" fill="#D9B569" fill-opacity=".2" stroke="#D9B569" stroke-width="1.9"/><path d="M124 160l18-12v24z" fill="#D9B569" opacity=".85"/><path d="M72 146c-6-8-4-16 4-18 6-1 8 4 4 6-3 2-4 6-2 10z" fill="#D9B569" opacity=".8"/><circle cx="76" cy="156" r="2.6" fill="#F3E9CB"/><path d="M62 168q10 8 22 6" fill="none" stroke="#F3E9CB" stroke-width="1.2" opacity=".6"/><path d="M26 150c0-6 6-10 12-10s12 4 12 10z" fill="#D9B569" opacity=".6"/><path d="M38 140v-14M38 132l8-6M38 136l-8-6" stroke="#D9B569" stroke-width="1.6" fill="none"/></g>""")

ART["al-amali-al-zajjaji"] = A(
    layout="plate", pal=('#3A2C1C', '#0B0803', '#FBF3DE'),
    art="""<defs><linearGradient id="alamalialzajjaji-bg" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#3A2C1C"/><stop offset=".55" stop-color="#221A0F"/><stop offset="1" stop-color="#0B0803"/></linearGradient></defs><rect width="200" height="300" fill="url(#alamalialzajjaji-bg)"/><rect x="7" y="7" width="186" height="286" fill="none" stroke="#C7A96A" stroke-width="1.1" opacity="0.36"/><rect x="11.5" y="11.5" width="177" height="277" fill="none" stroke="#C7A96A" stroke-width=".7" opacity="0.198"/><g transform="translate(0 -12)"><circle cx="100" cy="118" r="62" fill="none" stroke="#C7A96A" stroke-width="1.4" opacity=".55"/><circle cx="100" cy="118" r="55" fill="none" stroke="#C7A96A" stroke-width=".8" opacity=".3"/><circle cx="162.0" cy="118.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="159.9" cy="134.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="153.7" cy="149.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="143.8" cy="161.8" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="131.0" cy="171.7" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="116.0" cy="177.9" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="100.0" cy="180.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="84.0" cy="177.9" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="69.0" cy="171.7" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="56.2" cy="161.8" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="46.3" cy="149.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="40.1" cy="134.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="38.0" cy="118.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="40.1" cy="102.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="46.3" cy="87.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="56.2" cy="74.2" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="69.0" cy="64.3" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="84.0" cy="58.1" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="100.0" cy="56.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="116.0" cy="58.1" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="131.0" cy="64.3" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="143.8" cy="74.2" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="153.7" cy="87.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="159.9" cy="102.0" r="1.3" fill="#C7A96A" opacity=".45"/><circle cx="100" cy="86" r="8" fill="#C7A96A" opacity=".9"/><path d="M92 94c-8 3-12 10-12 20h40c0-10-4-17-12-20z" fill="#C7A96A" opacity=".9"/><path d="M100 78c-4 0-6 3-6 6h12c0-3-2-6-6-6z" fill="#EFE5CB"/><path d="M86 128h28l-4 5H90z" fill="#EFE5CB" opacity=".85"/><path d="M100 133v10M92 143h16" stroke="#C7A96A" stroke-width="1.6" opacity=".8"/><circle cx="85.1" cy="157.5" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M85.1 163.5c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="60.6" cy="137.8" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M60.6 143.8c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="54.5" cy="106.9" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M54.5 112.9c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="69.7" cy="79.4" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M69.7 85.4c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="99.1" cy="68.0" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M99.1 74.0c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="128.9" cy="78.2" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M128.9 84.2c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="145.1" cy="105.1" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M145.1 111.1c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="140.3" cy="136.2" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M140.3 142.2c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/><circle cx="116.6" cy="156.9" r="5.2" fill="#C7A96A" opacity=".85"/><path d="M116.6 162.9c-6 2-9 7-9 13h18c0-6-3-11-9-13z" fill="#C7A96A" opacity=".7"/></g>""")

# ===== the 2026-12 pass, batch 1 =====
# The ten covers that failed the "do I know the book without the title" test.
# Each entry below replaces the one drawn earlier for the same slug: these are
# assigned after it, so the later drawing wins.
# ---------- shared shapes -------------------------------------------------

def camel(cx, by, s, color, op=1):
    """A standing camel, facing right: body, hump, neck, head, four legs."""
    def q(x, y):
        return "%.1f %.1f" % (cx + x * s, by + y * s)
    out = ['<g fill="%s" opacity="%s">' % (color, op)]
    out.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f"/>'
               % (cx, by - 32 * s, 20 * s, 11 * s))
    out.append('<path d="M%s Q%s %s Z"/>' % (q(-12, -38), q(-1, -57), q(9, -37)))
    out.append('</g>')
    out.append('<path d="M%s Q%s %s" fill="none" stroke="%s" stroke-width="%.1f" stroke-linecap="round" opacity="%s"/>'
               % (q(16, -34), q(26, -42), q(29, -56), color, 8 * s, op))
    out.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="%s" opacity="%s" transform="rotate(-18 %.1f %.1f)"/>'
               % (cx + 33 * s, by - 58 * s, 7 * s, 4.4 * s, color, op,
                  cx + 33 * s, by - 58 * s))
    out.append('<path d="M%s l%.1f 0" stroke="%s" stroke-width="%.1f" stroke-linecap="round" opacity="%s"/>'
               % (q(26, -61), 4 * s, color, 2 * s, op))
    out.append('<g stroke="%s" stroke-width="%.1f" stroke-linecap="round" opacity="%s">' % (color, 4.4 * s, op))
    for lx in (-13, -7, 9, 16):
        out.append('<path d="M%s L%s"/>' % (q(lx, -24), q(lx, -1)))
    out.append('</g>')
    out.append('<path d="M%s q%.1f %.1f %.1f %.1f" fill="none" stroke="%s" stroke-width="%.1f" stroke-linecap="round" opacity="%s"/>'
               % (q(-19, -38), -4 * s, 8 * s, -2 * s, 16 * s, color, 2.2 * s, op))
    return "".join(out)


def chain_link(cx, cy, r, color, rot=0, w=6, op=1):
    return ('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="none" stroke="%s" '
            'stroke-width="%s" opacity="%s" transform="rotate(%s %.1f %.1f)"/>'
            % (cx, cy, r, r * .64, color, w, op, rot, cx, cy))


def bead(cx, cy, r, color, op=1):
    return ('<g opacity="%s"><circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>'
            '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#FFF6DC" opacity=".55"/></g>'
            % (op, cx, cy, r, color, cx - r * .32, cy - r * .34, r * .3))



# ---- تاريخ اليعقوبي: ساعة رملية، الزمن يمشي ------------------------------
ART["tarikh-al-yaqubi"] = A(
    layout="plate", pal=("#343C6B", "#0B0E22", "#F1E3C4"),
    art="""
    <g fill="none" stroke="#E7D7AE" stroke-opacity=".5" stroke-width="2.4">
      <path d="M64 44 L100 92 L64 152"/>
      <path d="M136 44 L100 92 L136 152"/>
      <path d="M64 44 L136 44 M64 152 L136 152"/>
    </g>
    <path d="M100 92 L72 72 Q100 64 128 72 Z" fill="#F2DFB0" opacity=".92"/>
    <path d="M100 92 L78 150 Q100 156 122 150 Z" fill="#F2DFB0" opacity=".32"/>
    <path d="M100 92 L82 152 Q100 138 118 152 Z" fill="#F2DFB0" opacity=".95"/>
    <path d="M100 92 L100 122" stroke="#F2DFB0" stroke-width="2.6" opacity=".9"/>
    <g fill="#E8C87A">
      <rect x="56" y="34" width="88" height="10" rx="4"/>
      <rect x="56" y="150" width="88" height="10" rx="4"/>
    </g>
    <g stroke="#E8C87A" stroke-width="1.6" opacity=".4" fill="none">
      <path d="M72 172h56M80 180h40"/>
    </g>""")

# ---- رحلة ابن جبير: قافلة على الكثبان ------------------------------------
ART["rihlat-ibn-jubayr"] = A(
    layout="plate", pal=("#C57A3C", "#4A2610", "#F9EAC8"),
    art="""
    <circle cx="146" cy="58" r="26" fill="#F8E4B4" opacity=".92"/>
    <path d="M0 150 Q40 122 78 146 Q118 172 160 144 Q182 132 200 140 L200 300 L0 300 Z" fill="#7A3F1C" opacity=".55"/>
    <path d="M0 168 Q46 146 92 168 Q140 192 200 166 L200 300 L0 300 Z" fill="#3A1C0B" opacity=".75"/>
    """ + camel(92, 176, 1.0, "#3A1C0B") + camel(163, 168, .74, "#3A1C0B", .92) + """
    <path d="M0 196 Q60 182 112 196 Q160 208 200 198" fill="none" stroke="#F6DFAE" stroke-width="1.6" opacity=".35"/>""")

# ---- تهافت الفلاسفة: العمود المكسور ---------------------------------------
ART["tahafut-al-falasifa"] = A(
    layout="plate", pal=("#3D3730", "#12100C", "#E9DEC7"),
    art="""
    <g fill="#E4D6B8">
      <path d="M52 148 L148 148 L156 160 L44 160 Z"/>
      <path d="M44 160 L156 160 L156 170 L44 170 Z" opacity=".8"/>
      <path d="M78 148 L78 62 L88 54 L112 54 L122 62 L122 148 Z"/>
    </g>
    <g stroke="#3D3730" stroke-width="2.2" opacity=".45">
      <path d="M90 66 L90 146 M100 60 L100 146 M110 66 L110 146"/>
    </g>
    <path d="M78 62 L86 52 L92 60 L98 50 L104 58 L112 50 L116 60 L122 62 L122 68 L78 68 Z" fill="#E4D6B8"/>
    <g transform="rotate(-13 100 30)" fill="#EFE3C6">
      <path d="M60 22 L140 22 L146 32 L54 32 Z"/>
      <path d="M54 32 L146 32 L146 42 L54 42 Z" opacity=".86"/>
    </g>
    <g fill="#E4D6B8" opacity=".7">
      <path d="M126 150 l10 -8 8 8 z"/>
      <path d="M138 158 l7 -6 6 6 z"/>
      <path d="M64 152 l9 -7 7 7 z"/>
    </g>""")

# ---- الكامل في اللغة: الدواة والقلم --------------------------------------
ART["al-kamil-fi-al-lugha"] = A(
    layout="paper", pal=("#EDE1C4", "#BFAF8A", "#1F1A10"),
    art="""
    <path d="M70 150 Q68 142 80 140 L120 140 Q132 142 130 150 L126 184 Q124 196 100 196 Q76 196 74 184 Z" fill="#241A10"/>
    <path d="M78 152 Q76 178 86 188" fill="none" stroke="#EDE1C4" stroke-width="2.4" opacity=".3"/>
    <ellipse cx="100" cy="140" rx="32" ry="7" fill="#3A2A18"/>
    <ellipse cx="100" cy="139" rx="23" ry="4.4" fill="#12100A"/>
    <path d="M88.6 155.3 L158.8 86.9 L157.2 85.1 L79.4 144.7 Z" fill="#241A10"/>
    <path d="M152.4 91.6 L157.2 85.1" stroke="#EDE1C4" stroke-width="1.2" opacity=".9"/>
    <path d="M155.4 92.4 L150.6 87.2" stroke="#EDE1C4" stroke-width="1" opacity=".55"/>
    <circle cx="168" cy="96" r="3.2" fill="#241A10" opacity=".7"/>
    <circle cx="174" cy="108" r="1.7" fill="#241A10" opacity=".45"/>""")

# ---- رسالة الغفران: درج صاعد إلى نجمة ------------------------------------
ART["risalat-al-ghufran"] = A(
    layout="plate", pal=("#4E3163", "#1A0F27", "#F3E4C7"),
    art="""
    <g fill="#F0DFB4" opacity=".55">
      <circle cx="42" cy="42" r="1.8"/><circle cx="66" cy="28" r="1.3"/>
      <circle cx="120" cy="34" r="1.5"/><circle cx="150" cy="70" r="1.2"/>
      <circle cx="34" cy="92" r="1.4"/><circle cx="168" cy="40" r="1.7"/>
    </g>
    <g fill="#F1DFB2">
      <path d="M22 168 L46 168 L46 156 L70 156 L70 144 L94 144 L94 132 L118 132 L118 120 L142 120 L142 108 L166 108 L166 96 L178 96 L178 178 L22 178 Z"/>
    </g>
    <path d="M22 178 L178 178 L178 186 L22 186 Z" fill="#E8C87A" opacity=".55"/>
    <g transform="translate(158 62)">
      <path d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6 Z" fill="#FBF0CF"/>
      <path d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6 Z" fill="none" stroke="#F1DFB2" stroke-width="1.4" opacity=".5" transform="rotate(45)"/>
    </g>""")

# ---- صحيح البخاري: مصحف على رحل ------------------------------------------
ART["sahih-al-bukhari"] = A(
    layout="plate", pal=("#3E3A22", "#0F0D06", "#F0E1BD"),
    art="""
    <g stroke="#7A5A28" stroke-width="8" stroke-linecap="round">
      <path d="M60 200 L140 152"/>
      <path d="M140 200 L60 152"/>
    </g>
    <g stroke="#4A3416" stroke-width="2.2" opacity=".8">
      <path d="M60 200 L72 192 M140 200 L128 192"/>
    </g>
    <g>
      <path d="M52 92 L136 92 L136 158 L52 158 Z" fill="#F3E7C6"/>
      <g stroke="#C7A96A" stroke-width="1" opacity=".8">
        <path d="M56 96 L56 154 M60 96 L60 154 M64 96 L64 154 M68 96 L68 154"/>
      </g>
      <path d="M70 88 L136 88 L136 160 L70 160 Z" fill="#E9D9B2"/>
      <path d="M128 88 L136 88 L136 160 L128 160 Z" fill="#B08A3E"/>
      <g stroke="#7A5A28" stroke-width="1.4" opacity=".8">
        <path d="M128 108 L136 108 M128 140 L136 140"/>
      </g>
      <path d="M78 98 L122 98 L122 150 L78 150 Z" fill="none" stroke="#B08A3E" stroke-width="1.3" opacity=".75"/>
      <path d="M100 104 L108 118 L100 132 L92 118 Z" fill="#B08A3E" opacity=".8"/>
      <g fill="#B08A3E" opacity=".55">
        <circle cx="82" cy="102" r="1.8"/><circle cx="118" cy="102" r="1.8"/>
        <circle cx="82" cy="146" r="1.8"/><circle cx="118" cy="146" r="1.8"/>
      </g>
      <g fill="#7A5A28">
        <rect x="66" y="100" width="8" height="15" rx="2"/>
        <rect x="66" y="134" width="8" height="15" rx="2"/>
      </g>
      <path d="M116 160 L116 180 L110 174 L104 180 L104 160 Z" fill="#B08A3E" opacity=".9"/>
    </g>""")

# ---- سنن الترمذي: سلسلة السند -------------------------------------------
ART["sunan-al-tirmidhi"] = A(
    layout="plate", pal=("#43222B", "#140609", "#F4E5C3"),
    art="""
    <circle cx="100" cy="34" r="9" fill="none" stroke="#E9CE92" stroke-width="5"/>
    """ + chain_link(100, 54, 17, "#E9CE92", 0, 5.4) \
        + chain_link(100, 80, 17, "#E9CE92", 90, 5.4) \
        + chain_link(100, 106, 17, "#E9CE92", 0, 5.4) \
        + chain_link(100, 132, 17, "#E9CE92", 90, 5.4) + """
    <g fill="#E9CE92">
      <circle cx="100" cy="158" r="13"/>
      <circle cx="100" cy="158" r="6" fill="#43222B"/>
    </g>
    <g stroke="#E9CE92" stroke-width="1.5" opacity=".4" fill="none">
      <path d="M72 180 L128 180"/>
    </g>""")

# ---- حي بن يقظان: وحده على التل ------------------------------------------
ART["hayy-ibn-yaqzan"] = A(
    layout="plate", pal=("#243A56", "#0A1526", "#EFE0BB"),
    art="""
    <g fill="#F2E6C4" opacity=".85">
      <circle cx="38" cy="44" r="1.8"/><circle cx="62" cy="26" r="1.2"/>
      <circle cx="150" cy="36" r="1.6"/><circle cx="170" cy="58" r="1.1"/>
      <circle cx="124" cy="24" r="1.3"/><circle cx="26" cy="74" r="1.2"/>
    </g>
    <g>
      <circle cx="150" cy="56" r="22" fill="#F5E9C6"/>
      <circle cx="140" cy="49" r="20" fill="#243A56"/>
    </g>
    <path d="M0 206 Q54 148 100 146 Q148 144 200 204 L200 300 L0 300 Z" fill="#0E1B2C" opacity=".9"/>
    <path d="M0 218 Q54 168 100 166 Q150 164 200 214 L200 300 L0 300 Z" fill="#050C16"/>
    <g fill="#F0E3BE">
      <circle cx="100" cy="120" r="9"/>
      <path d="M91 132 L109 132 L113 160 L105 160 L100 149 L95 160 L87 160 Z"/>
      <path d="M94 130 L106 130 L106 134 L94 134 Z"/>
    </g>""")

# ---- العقد الفريد: العقد ------------------------------------------------
ART["al-iqd-al-farid"] = A(
    layout="plate", pal=("#1B2440", "#060912", "#F6E4C0"),
    art="""
    <path d="M28 62 Q100 176 172 62" fill="none" stroke="#C9A24E" stroke-width="1.6" opacity=".45"/>
    """ + "".join(bead(*p) for p in [
        (31, 63, 6.6, "#F0D89C"), (44, 80, 7.4, "#F0D89C"), (58, 96, 7.8, "#E8C87A"),
        (73, 110, 8.2, "#F0D89C"), (87, 122, 8.4, "#E8C87A"),
        (113, 122, 8.4, "#E8C87A"), (127, 110, 8.2, "#F0D89C"),
        (142, 96, 7.8, "#E8C87A"), (156, 80, 7.4, "#F0D89C"), (169, 63, 6.6, "#F0D89C")]) + """
    <g>
      <path d="M100 138 L114 156 L100 178 L86 156 Z" fill="#F0D89C"/>
      <path d="M100 138 L114 156 L100 178 L86 156 Z" fill="none" stroke="#B08A3E" stroke-width="1.4"/>
      <circle cx="100" cy="156" r="4" fill="#1B2440" opacity=".55"/>
    </g>
    <g fill="#F6E4C0" opacity=".5">
      <circle cx="46" cy="34" r="1.5"/><circle cx="152" cy="30" r="1.3"/><circle cx="176" cy="96" r="1.2"/>
    </g>""")

# ---- البيان والتبيين: سرلوح مذهّب ---------------------------------------
ART["al-bayan-wa-tabyin"] = A(
    layout="paper", pal=("#F7E9C6", "#D8B77E", "#221507"),
    art="""
    <rect x="20" y="46" width="160" height="88" fill="#2B4A7A" opacity=".12"/>
    <rect x="20" y="46" width="160" height="88" fill="none" stroke="#2B4A7A" stroke-width="3"/>
    <rect x="26" y="52" width="148" height="76" fill="none" stroke="#B08A3E" stroke-width="1.6"/>
    <g stroke="#B08A3E" stroke-width="1.4" opacity=".9" fill="none">
      <path d="M32 122 L32 112 M40 122 L40 112 M48 122 L48 112 M56 122 L56 112
               M64 122 L64 112 M136 122 L136 112 M144 122 L144 112 M152 122 L152 112
               M160 122 L160 112 M168 122 L168 112"/>
    </g>
    <g fill="#2B4A7A">
      <path d="M100 62 L113 76 L100 90 L87 76 Z"/>
      <path d="M100 92 L112 104 L100 116 L88 104 Z" opacity=".8"/>
    </g>
    <g fill="none" stroke="#B08A3E" stroke-width="2">
      <path d="M84 74 Q70 62 54 74 Q44 82 54 94 Q70 106 84 94"/>
      <path d="M116 74 Q130 62 146 74 Q156 82 146 94 Q130 106 116 94"/>
      <path d="M54 74 Q44 74 38 66 M146 74 Q156 74 162 66"/>
      <path d="M84 88 Q70 96 56 90 M116 88 Q130 96 144 90"/>
    </g>
    <g fill="#B08A3E">
      <circle cx="38" cy="64" r="3.2"/><circle cx="162" cy="64" r="3.2"/>
      <circle cx="54" cy="95" r="2.2"/><circle cx="146" cy="95" r="2.2"/>
      <circle cx="56" cy="89" r="1.8"/><circle cx="144" cy="89" r="1.8"/>
    </g>
    <g fill="none" stroke="#2B4A7A" stroke-width="1.2" opacity=".55">
      <path d="M20 138 L180 138"/>
    </g>""")
