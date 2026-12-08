# -*- coding: utf-8 -*-
"""
Atölye Döşeme — site oluşturucu
--------------------------------
Ortak header / footer tek yerde durur; ana sayfa ve hizmet sayfaları buradan üretilir.

Kullanım (web-sitesi klasöründe):   python _kaynak/build.py

- Ana sayfa içeriği:      _kaynak/anasayfa.html  (sadece <main> kısmı)
- Hizmet sayfaları:        aşağıdaki HIZMETLER listesi
- Firma bilgileri:         FIRMA sözlüğü
Bir şeyi değiştirdikten sonra betiği tekrar çalıştırmanız yeterli.
"""
import json, os, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://atolyekayseri.com"  # alan adı (sonunda / yok)
TURNSTILE_SITEKEY = ""  # Cloudflare Turnstile "site key" (herkese açık); boşsa doğrulama kapalı

FIRMA = {
    "ad": "Atölye Döşeme",
    "google_ad": "Atölye Kayseri",
    "slogan": "Mobilyaya Dair Her Şey",
    "tel1": "0530 642 69 99", "tel1_link": "+905306426999",
    "wa": "905306426999",
    "adres_satir1": "Osmanlı Mah. Işıldak Sk. No: 1/B",
    "adres_satir2": "38150 Melikgazi / Kayseri",
    "harita": "https://share.google/zKlOnqkNje296KfT0",
    "instagram": "https://www.instagram.com/atolye_kayseri/",
}

# ---------------------------------------------------------------------------
# HİZMETLER  (görselleri değiştirmek için "gorsel" alanını güncelleyin)
# ---------------------------------------------------------------------------
HIZMETLER = [
    {
        "slug": "yerinde-mobilya-kesfi",
        "ad": "Yerinde Mobilya İnceleme ve Keşif",
        "kisa": "Yerinde Keşif",
        "seo_baslik": "Kayseri Ücretsiz Mobilya Keşfi | Evde Koltuk İnceleme",
        "seo_aciklama": "Kayseri'de evinize gelip koltuk ve mobilyalarınızı ücretsiz inceliyoruz. Kumaş seçenekleri, ölçü ve yerinde net fiyat teklifi.",
        "baslik_html": "Evinizde <span class=\"text-gold\">ücretsiz</span> keşif.",
        "giris": "Ustamız evinize gelir, mobilyanızı yerinde inceler, ihtiyacı birlikte belirler ve size net bir fiyat verir. Hiçbir yükümlülük olmadan.",
        "gorsel": "g-krem.webp",
        "paragraflar": [
            "Bir koltuğun ne kadar yenilemeye ihtiyaç duyduğunu fotoğrafla anlamak her zaman mümkün olmaz. Süngerin durumu, iskeletin sağlamlığı, yayların esnekliği ancak yerinde incelemeyle doğru tespit edilir.",
            "Keşif sırasında kumaş kartelamızı yanımızda getiriyor, evinizin dekoruna uygun renk ve dokuyu birlikte seçiyoruz. Yapılacak işlemleri ve teslim tarihini net şekilde paylaşıyoruz.",
        ],
        "kapsam": ["Koltuk, köşe takımı, sandalye ve berjerlerin detaylı incelemesi", "Sünger, yay ve iskelet durumunun kontrolü", "Kumaş kartelası ile renk ve doku seçimi", "Ölçü alma", "Yerinde, net fiyat teklifi", "Teslim alma ve teslimat planlaması"],
        "ne_zaman": ["Mobilyanızı yenilemek istiyor ama nereden başlayacağınızı bilmiyorsanız", "Birden fazla parçayı aynı anda yeniletmek istiyorsanız", "Kumaşı evinizin ışığında görerek seçmek istiyorsanız", "Fiyatı önceden net olarak bilmek istiyorsanız"],
        "sss": [
            ("Keşif ücretli mi?", "Hayır, keşif ve fiyat teklifi tamamen ücretsizdir."),
            ("Keşif ne kadar sürer?", "Mobilya sayısına göre değişmekle birlikte genellikle kısa bir ziyaret yeterli olur."),
            ("Keşif sonrası iş vermek zorunda mıyım?", "Hayır. Teklifimizi değerlendirip karar vermek tamamen size kalmış."),
        ],
        "ilgili": ["adresten-mobilya-teslim-alma", "koltuk-doseme-kaplama", "koltuk-kumasi-degisimi"],
    },
    {
        "slug": "adresten-mobilya-teslim-alma",
        "ad": "Adresten Mobilya Teslim Alma",
        "kisa": "Adresten Teslim Alma",
        "seo_baslik": "Kayseri Adresten Koltuk Teslim Alma ve Teslimat",
        "seo_aciklama": "Kayseri'de mobilyanızı adresinizden teslim alıyor, atölyemizde yeniliyor ve kapınıza geri teslim ediyoruz. Taşıma derdi yok.",
        "baslik_html": "Kapınızdan alırız, <span class=\"text-gold\">kapınıza</span> getiririz.",
        "giris": "Mobilyanızı taşımakla uğraşmayın. Adresinizden özenle teslim alıyor, atölyemizde yeniliyor ve kapınıza geri teslim ediyoruz.",
        "gorsel": "g-balkon.webp",
        "paragraflar": [
            "Büyük bir köşe takımını ya da ağır bir kanepeyi atölyeye götürmek çoğu zaman en zor kısımdır. Bu yüzden taşıma sürecini tamamen biz üstleniyoruz.",
            "Mobilyalarınızı çizilmeye ve darbeye karşı koruyarak taşıyor, işlem tamamlandığında evinize getirip yerine yerleştiriyoruz.",
        ],
        "kapsam": ["Adresinizden teslim alma", "Taşıma sırasında koruma ve özenli yükleme", "Atölyeye güvenli nakliye", "İşlem sonrası adresinize teslimat", "Mobilyanın yerine yerleştirilmesi"],
        "ne_zaman": ["Büyük ya da ağır mobilyalarınız varsa", "Taşıma aracınız yoksa", "Zamanınızı taşımaya ayırmak istemiyorsanız", "Apartman katlarında taşıma zorluğu yaşıyorsanız"],
        "sss": [
            ("Teslim alma için ayrı ücret var mı?", "Taşıma koşulları keşif sırasında konuşulur ve fiyat teklifine net olarak yazılır."),
            ("Teslim alma günü nasıl belirleniyor?", "Size uygun gün ve saati birlikte planlıyoruz."),
            ("Kayseri dışından teslim alıyor musunuz?", "Bölgeniz için bizi arayın, durumu birlikte değerlendirelim."),
        ],
        "ilgili": ["yerinde-mobilya-kesfi", "kose-takimi-yenileme", "koltuk-doseme-kaplama"],
    },
    {
        "slug": "koltuk-doseme-kaplama",
        "ad": "Koltuk Döşeme ve Kaplama",
        "kisa": "Koltuk Döşeme",
        "seo_baslik": "Kayseri Koltuk Döşeme ve Kaplama | Atölye Döşeme",
        "seo_aciklama": "Kayseri'de koltuk döşeme ve kaplama: seçtiğiniz kumaş ve modelle koltuklarınızı sıfırdan döşüyoruz. Ücretsiz keşif, adresten teslim alma.",
        "baslik_html": "Koltuklarınız <span class=\"text-gold\">sıfırdan</span> döşensin.",
        "giris": "Eski kaplamayı tamamen söküyor, iç yapıyı elden geçiriyor ve koltuklarınızı seçtiğiniz kumaş ve modelle yeniden döşüyoruz.",
        "gorsel": "hero.webp",
        "paragraflar": [
            "Koltuk döşeme, bir mobilyayı yenilemenin en kapsamlı yoludur. Sadece dış görünümü değil, oturum konforunu ve dayanıklılığı da baştan ele alırız.",
            "Dikiş detayları, kapitone, biye ve dikey çizgiler gibi modern tasarım dokunuşlarıyla koltuğunuz yepyeni bir mobilyaya dönüşür.",
        ],
        "kapsam": ["Eski kaplamanın sökülmesi", "İskelet ve bağlantıların kontrolü", "Gerekirse sünger ve elyaf yenileme", "Seçtiğiniz kumaşla yeni kaplama", "Dikiş, kapitone ve detay işçiliği", "Kalite kontrol ve teslimat"],
        "ne_zaman": ["Kumaş yıpranmış, yırtılmış ya da solmuşsa", "Koltuğun modeli artık evinize uymuyorsa", "Oturumlar çökmüş ve konfor kaybolmuşsa", "Sağlam iskeletli bir mobilyayı atmak istemiyorsanız"],
        "sss": [
            ("Döşeme mi, yeni koltuk mu daha mantıklı?", "İskeleti sağlam koltuklarda döşeme genellikle daha ekonomik ve uzun ömürlüdür. Keşifte size dürüstçe yol gösteriyoruz."),
            ("Modeli değiştirebilir miyiz?", "Evet, kol, sırt ve dikiş detaylarında birçok değişiklik yapılabilir."),
            ("Ne kadar sürer?", "Parça sayısına ve işleme göre değişir; teslim tarihini keşifte net olarak veriyoruz."),
        ],
        "ilgili": ["koltuk-kumasi-degisimi", "sunger-yay-degisimi", "kose-takimi-yenileme"],
    },
    {
        "slug": "koltuk-kumasi-degisimi",
        "ad": "Koltuk Kumaşı Değişimi",
        "kisa": "Kumaş Değişimi",
        "seo_baslik": "Kayseri Koltuk Kumaşı Değişimi | Geniş Kumaş Seçenekleri",
        "seo_aciklama": "Kayseri'de koltuk kumaşı değişimi. Kadife, keten, babyface ve leke tutmaz kumaş seçenekleriyle koltuklarınızı yeniliyoruz.",
        "baslik_html": "Yeni kumaş, <span class=\"text-gold\">yeni</span> bir ev havası.",
        "giris": "Geniş kumaş kartelamızdan evinize uygun renk ve dokuyu birlikte seçiyor, koltuklarınıza kusursuz şekilde uyguluyoruz.",
        "gorsel": "g-yesil.webp",
        "paragraflar": [
            "Kumaş değişimi, bir salonun havasını en hızlı değiştiren dokunuştur. Doğru renk ve doku, mobilyanızı modern ve ferah gösterir.",
            "Evcil hayvanı ya da küçük çocuğu olan evler için leke tutmaz ve dayanıklı kumaş seçeneklerini öneriyoruz.",
        ],
        "kapsam": ["Kumaş kartelasından renk ve doku seçimi", "Eski kumaşın sökülmesi", "Kalıp çıkarma ve hassas kesim", "Yeni kumaşın gergin ve düzgün uygulanması", "Minder ve kırlent kılıfları (isteğe bağlı)"],
        "ne_zaman": ["Kumaş solmuş, tüylenmiş ya da lekelenmişse", "Dekorasyon değişikliği yaptıysanız", "Evcil hayvan tırmalamaları varsa", "Sünger ve iskelet sağlam, sadece görünüm eskimişse"],
        "sss": [
            ("Hangi kumaş türleri var?", "Kadife, keten görünümlü, babyface, şönil ve leke tutmaz kumaşlar başta olmak üzere birçok seçenek sunuyoruz."),
            ("Kumaşı kendim getirebilir miyim?", "Evet, kendi kumaşınızla da çalışabiliriz. Miktarı keşifte birlikte hesaplıyoruz."),
            ("Sadece kumaş mı değişir?", "İstenirse sadece kumaş değişir; keşifte sünger ve iskelet durumunu da kontrol ederek bilgi veriyoruz."),
        ],
        "ilgili": ["koltuk-doseme-kaplama", "sandalye-berjer-yenileme", "sunger-yay-degisimi"],
    },
    {
        "slug": "sunger-yay-degisimi",
        "ad": "Sünger ve Yay Değişimi",
        "kisa": "Sünger & Yay",
        "seo_baslik": "Kayseri Koltuk Sünger ve Yay Değişimi | Çöken Koltuk Tamiri",
        "seo_aciklama": "Kayseri'de çöken koltuk oturumları için sünger ve yay değişimi. Yüksek yoğunluklu sünger ile ilk günkü konfor.",
        "baslik_html": "Çöken oturumlara <span class=\"text-gold\">ilk günkü</span> konfor.",
        "giris": "Oturduğunuzda çöken, yaylanmayan ya da rahatsız eden koltuklarınızı yüksek yoğunluklu sünger ve sağlam yay sistemleriyle yeniliyoruz.",
        "gorsel": "g-sandikli.webp",
        "paragraflar": [
            "Koltuk konforunun sırrı içinde saklıdır. Zamanla sünger yoğunluğunu kaybeder, yaylar gevşer ve oturumlar çöker.",
            "Kumaşı sağlam olan koltuklarda sadece iç yapıyı yenileyerek hem bütçenizi korur hem de konforu geri getiririz.",
        ],
        "kapsam": ["Oturum ve sırt süngerlerinin yenilenmesi", "Yüksek yoğunluklu sünger seçenekleri", "Yay ve kolon sistemlerinin değişimi", "Elyaf ve dolgu yenileme", "Kumaşın özenle sökülüp geri takılması"],
        "ne_zaman": ["Oturduğunuzda koltuk çok fazla çöküyorsa", "Yaylar ses yapıyor ya da batıyorsa", "Oturumlarda kalıcı izler oluştuysa", "Kumaş iyi durumda ama konfor kaybolduysa"],
        "sss": [
            ("Kumaşı değiştirmeden sünger değişir mi?", "Evet. Kumaşı özenle söküp iç yapıyı yeniledikten sonra geri takıyoruz."),
            ("Sünger sertliğini seçebilir miyim?", "Evet, sert, orta ya da yumuşak oturum tercihinize göre sünger yoğunluğu belirliyoruz."),
            ("Yaylı mı süngerli mi daha iyi?", "Koltuğun yapısına göre değişir; keşifte en uygun çözümü öneriyoruz."),
        ],
        "ilgili": ["koltuk-doseme-kaplama", "mobilya-iskeleti-tamiri", "kose-takimi-yenileme"],
    },
    {
        "slug": "sandalye-berjer-yenileme",
        "ad": "Sandalye ve Berjer Yenileme",
        "kisa": "Sandalye & Berjer",
        "seo_baslik": "Kayseri Sandalye ve Berjer Yenileme | Sandalye Döşeme",
        "seo_aciklama": "Kayseri'de sandalye döşeme, sandalye minderi ve berjer yenileme. Tekli parçalarınızı tarzınıza göre yeniliyoruz.",
        "baslik_html": "Tekli parçalara <span class=\"text-gold\">büyük</span> fark.",
        "giris": "Yemek sandalyelerinden berjerlere kadar tekli parçalarınızı yeni kumaş, sünger ve detaylarla tarzınıza göre yeniliyoruz.",
        "gorsel": "g-turuncu.webp",
        "paragraflar": [
            "Yemek odası sandalyeleri ve berjerler en çok kullanılan, en çabuk yıpranan parçalardır. Doğru kumaş seçimiyle odanın bütün havası değişebilir.",
            "Ahşap kısımlarda gerekli onarım, boya ve vernik işlemlerini de aynı süreçte yaparak parçalarınızı bütünüyle yeniliyoruz.",
        ],
        "kapsam": ["Sandalye oturum ve sırt döşemesi", "Berjer ve tekli koltuk yenileme", "Sünger değişimi", "Gevşeyen bağlantıların sağlamlaştırılması", "Ahşap kısımlarda boya ve vernik (isteğe bağlı)"],
        "ne_zaman": ["Sandalye minderleri lekelenmiş ya da yıpranmışsa", "Sandalyeler sallanıyorsa", "Berjerinizi salonun yeni dekoruna uydurmak istiyorsanız", "Takım halindeki sandalyeleri topluca yenilemek istiyorsanız"],
        "sss": [
            ("Kaç sandalye için hizmet veriyorsunuz?", "Tek bir parçadan takım halindeki sandalyelere kadar her adet için hizmet veriyoruz."),
            ("Ahşap rengi de değişir mi?", "İsterseniz ahşap kısımları boya ve vernikle yeniliyoruz."),
            ("Leke tutmaz kumaş var mı?", "Evet, özellikle yemek sandalyeleri için leke tutmaz kumaşları öneriyoruz."),
        ],
        "ilgili": ["koltuk-kumasi-degisimi", "ahsap-mobilya-tamiri", "mobilya-restorasyonu"],
    },
    {
        "slug": "mobilya-iskeleti-tamiri",
        "ad": "Mobilya İskeleti Tamiri",
        "kisa": "İskelet Tamiri",
        "seo_baslik": "Kayseri Koltuk İskeleti Tamiri | Kırık Koltuk Onarımı",
        "seo_aciklama": "Kayseri'de kırılan, gevşeyen ya da sallanan koltuk ve mobilya iskeletlerini onarıyor, uzun ömürlü hale getiriyoruz.",
        "baslik_html": "Sağlam iskelet, <span class=\"text-gold\">uzun</span> ömür.",
        "giris": "Kırılan, çatlayan, gevşeyen ya da sallanan mobilya iskeletlerini onarıyor ve güçlendirerek uzun ömürlü hale getiriyoruz.",
        "gorsel": "g-baza.webp",
        "paragraflar": [
            "Bir koltuğun ömrünü belirleyen asıl unsur iskeletidir. Gıcırdayan, sallanan ya da kırılan bir iskelet, en güzel kumaşı bile kısa sürede bozar.",
            "Hasarlı parçaları değiştiriyor, bağlantıları yeniden yapıyor ve gerektiğinde ek destekler ile iskeleti güçlendiriyoruz.",
        ],
        "kapsam": ["Kırık ve çatlak ahşap parçaların değişimi", "Gevşeyen bağlantıların yeniden yapılması", "Ek destek ve güçlendirme", "Kanepe ve baza mekanizması kontrolü", "Ayak ve taban onarımı"],
        "ne_zaman": ["Koltuk gıcırdıyor ya da sallanıyorsa", "Oturunca bir taraf eğiliyorsa", "Kol veya sırt kısmı oynuyorsa", "Açılır kanepe ya da baza mekanizması zorlanıyorsa"],
        "sss": [
            ("Kumaşı sökmeden tamir yapılır mı?", "Hasarın yerine bağlı. Gerekiyorsa kumaşı özenle söküp onarım sonrası geri takıyoruz."),
            ("Kanepe mekanizması tamir ediliyor mu?", "Evet, açılır kanepe ve sandıklı baza mekanizmalarını kontrol edip onarıyoruz."),
            ("Tamir mi yenisi mi?", "Keşifte iskeletin durumunu değerlendirip size en mantıklı seçeneği dürüstçe söylüyoruz."),
        ],
        "ilgili": ["sunger-yay-degisimi", "ahsap-mobilya-tamiri", "koltuk-doseme-kaplama"],
    },
    {
        "slug": "ahsap-mobilya-tamiri",
        "ad": "Ahşap Mobilya Tamiri",
        "kisa": "Ahşap Tamiri",
        "seo_baslik": "Kayseri Ahşap Mobilya Tamiri | Boya, Vernik ve Onarım",
        "seo_aciklama": "Kayseri'de ahşap mobilya tamiri: çizik, kırık ve aşınmış ahşap yüzeyleri onarıyor, boya ve vernikle yeniliyoruz.",
        "baslik_html": "Ahşabın <span class=\"text-gold\">ilk günkü</span> ışıltısı.",
        "giris": "Çizik, kırık ve aşınmış ahşap yüzeyleri onarıyor; zımpara, boya ve vernik işlemleriyle mobilyanıza yeniden hayat veriyoruz.",
        "gorsel": "g-sark.webp",
        "paragraflar": [
            "Ahşap mobilyalar doğru bakımla nesiller boyu kullanılabilir. Zamanla oluşan çizikler, darbeler ve renk kayıpları ustalıkla giderilebilir.",
            "Koltuk ve sandalyelerin ahşap kol, ayak ve çerçevelerinden masa ve dolaplara kadar ahşap yüzeyleri yeniliyoruz.",
        ],
        "kapsam": ["Çizik ve darbe onarımı", "Kırık parçaların yapıştırılması ya da yenilenmesi", "Zımpara ve yüzey hazırlığı", "Boya, renk değişimi ve vernik", "Ayak ve kulp yenileme"],
        "ne_zaman": ["Ahşap yüzeylerde çizik ve darbeler varsa", "Rengi solmuş ya da vernik kalkmışsa", "Koltuk ayakları kırılmış ya da sallanıyorsa", "Ahşap rengini yeni dekora uydurmak istiyorsanız"],
        "sss": [
            ("Renk değişimi yapılabilir mi?", "Evet, ahşabı zımparalayıp istediğiniz renge boyayabiliyoruz."),
            ("Sadece ayak değişimi yapıyor musunuz?", "Evet, koltuk ve sandalye ayaklarını modern modellerle değiştirebiliyoruz."),
            ("Masa ve dolap da tamir ediliyor mu?", "Keşifte parçanın durumunu görüp değerlendiriyoruz."),
        ],
        "ilgili": ["mobilya-restorasyonu", "sandalye-berjer-yenileme", "mobilya-iskeleti-tamiri"],
    },
    {
        "slug": "mobilya-restorasyonu",
        "ad": "Mobilya Restorasyonu",
        "kisa": "Restorasyon",
        "seo_baslik": "Kayseri Mobilya Restorasyonu | Eski Koltuk Yenileme",
        "seo_aciklama": "Kayseri'de mobilya restorasyonu. Hatırası olan, değer verdiğiniz mobilyaları aslına sadık kalarak yeniden hayata döndürüyoruz.",
        "baslik_html": "Hatıraları <span class=\"text-gold\">yaşatıyoruz</span>.",
        "giris": "Aileden kalan, hatırası olan ya da değer verdiğiniz mobilyalarınızı aslına sadık kalarak, iskeletinden kumaşına kadar bütünüyle yeniliyoruz.",
        "gorsel": "sonra.webp",
        "paragraflar": [
            "Bazı mobilyalar sadece eşya değildir; bir hatırayı, bir dönemi taşır. Restorasyon, bu değerleri koruyarak mobilyaya yeni bir ömür kazandırmaktır.",
            "İskelet onarımından ahşap yenilemeye, sünger değişiminden kumaşa kadar tüm aşamaları tek elden yürütüyoruz.",
        ],
        "kapsam": ["Detaylı durum tespiti", "İskelet ve ahşap onarımı", "Ahşap yüzey yenileme, boya ve vernik", "Sünger, yay ve dolgu yenileme", "Aslına uygun ya da modern kumaş kaplama"],
        "ne_zaman": ["Değerli, eski bir mobilyanız varsa", "Mobilya birden fazla yerden yıpranmışsa", "Aslına sadık bir yenileme istiyorsanız", "Eski bir parçaya modern bir dokunuş katmak istiyorsanız"],
        "sss": [
            ("Orijinal görünüm korunabilir mi?", "Evet, isterseniz aslına sadık kalıyor, isterseniz modern bir yorum katıyoruz."),
            ("Restorasyon ne kadar sürer?", "Mobilyanın durumuna göre değişir; keşifte net bir takvim veriyoruz."),
            ("Antika parçalarla çalışıyor musunuz?", "Parçanın durumunu yerinde görerek değerlendiriyoruz."),
        ],
        "ilgili": ["ahsap-mobilya-tamiri", "mobilya-iskeleti-tamiri", "koltuk-doseme-kaplama"],
    },
    {
        "slug": "kose-takimi-yenileme",
        "ad": "Köşe Takımı Yenileme",
        "kisa": "Köşe Takımı",
        "seo_baslik": "Kayseri Köşe Takımı Yenileme ve Döşeme | Atölye Döşeme",
        "seo_aciklama": "Kayseri'de köşe takımı yenileme: kumaş, sünger ve modül yenileme ile köşe koltuğunuz yepyeni. Şark köşesi ve balkon köşesi de yapılır.",
        "baslik_html": "Köşe takımınız <span class=\"text-gold\">yepyeni</span>.",
        "giris": "Köşe takımlarınızı ölçüsüne göre yeniden döşüyor; modül, minder ve sünger yapısını baştan ele alarak ilk günkü haline getiriyoruz.",
        "gorsel": "g-moduler.webp",
        "paragraflar": [
            "Köşe takımları salonun en büyük ve en çok kullanılan parçasıdır. Bu yüzden yıpranma da en çok onlarda görülür.",
            "Modüler köşelerden şark köşelerine ve balkon köşelerine kadar her tip köşe takımını yeniliyoruz.",
        ],
        "kapsam": ["Tüm modüllerin kumaş değişimi", "Oturum ve sırt süngerlerinin yenilenmesi", "Minder ve kırlent yenileme", "Sandık ve mekanizma kontrolü", "Şark köşesi ve balkon köşesi uygulamaları"],
        "ne_zaman": ["Köşe takımının kumaşı yıpranmışsa", "Belirli modüllerde çökme varsa", "Salonun dekorunu yeniliyorsanız", "Köşe takımını farklı bir odada kullanmak istiyorsanız"],
        "sss": [
            ("Köşe takımının bir kısmı yenilenebilir mi?", "Evet, sadece ihtiyaç olan modülleri de yenileyebiliyoruz."),
            ("Şark köşesi yapıyor musunuz?", "Evet, şark köşesi ve balkon köşesi uygulamaları yapıyoruz."),
            ("Büyük köşe takımını nasıl taşıyorsunuz?", "Modülleri özenle sökerek adresinizden teslim alıyor ve aynı şekilde geri kuruyoruz."),
        ],
        "ilgili": ["koltuk-doseme-kaplama", "sunger-yay-degisimi", "adresten-mobilya-teslim-alma"],
    },
]
BY_SLUG = {h["slug"]: h for h in HIZMETLER}

WA_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>'
PIN_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>'
IG_SVG = '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.3-3.6a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z"/></svg>'
PHONE_SVG = '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>'


def esc(t):
    return html.escape(t, quote=True)


def head(title, desc, p, extra="", path="", image="hero.webp"):
    url = f"{SITE}/{path}"
    return f"""<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}" />
  <meta name="theme-color" content="#1E0F63" />
  <link rel="canonical" href="{url}" />
  <link rel="icon" type="image/png" href="{p}assets/img/favicon.png" />
  <link rel="apple-touch-icon" href="{p}assets/img/favicon.png" />
  <meta property="og:title" content="{esc(title)}" />
  <meta property="og:description" content="{esc(desc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="{url}" />
  <meta property="og:image" content="{SITE}/assets/img/og/{image.rsplit('.', 1)[0]}.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:site_name" content="Atölye Döşeme" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta property="og:locale" content="tr_TR" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{p}assets/css/style.css" />{extra}
</head>
<body>
"""


def header(p, home):
    drop = "\n".join(
        f'            <a href="{p}hizmetler/{h["slug"]}.html">{esc(h["ad"])}</a>' for h in HIZMETLER
    )
    return f"""
  <header class="header" id="header">
    <div class="container header__inner">
      <a href="{home or '#anasayfa'}" class="header__logo" aria-label="Atölye Döşeme ana sayfa">
        <img src="{p}assets/img/logo-white.png" alt="Atölye Döşeme logosu" class="logo--light" width="600" height="371" />
        <img src="{p}assets/img/logo.png" alt="" aria-hidden="true" class="logo--dark" width="700" height="406" />
      </a>

      <nav class="nav" id="nav" aria-label="Ana menü">
        <div class="nav__drop">
          <a href="{home}#hizmetler">Hizmetler <span class="nav__caret">▾</span></a>
          <div class="nav__menu">
{drop}
          </div>
        </div>
        <a href="{home}#surec">Nasıl Çalışırız</a>
        <a href="{home}#oncesonra">Önce / Sonra</a>
        <a href="{home}#galeri">Çalışmalar</a>
        <a href="{home}#sss">SSS</a>
        <a href="{home}#iletisim">İletişim</a>
        <a href="{p}teklif-al.html" class="btn btn--gold nav__cta">Teklif Al</a>
      </nav>

      <div class="header__actions">
        <a href="tel:{FIRMA['tel1_link']}" class="header__phone">{PHONE_SVG}<span>{FIRMA['tel1']}</span></a>
        <a href="{p}teklif-al.html" class="btn btn--gold btn--sm">Teklif Al</a>
        <button class="burger" id="burger" aria-label="Menüyü aç" aria-expanded="false"><span></span><span></span></button>
      </div>
    </div>
  </header>
"""


def footer(p, home):
    hz = "\n".join(
        f'        <a href="{p}hizmetler/{h["slug"]}.html">{esc(h["kisa"])}</a>' for h in HIZMETLER[2:8]
    )
    return f"""
  <footer class="footer">
    <div class="container footer__inner">
      <div class="footer__brand">
        <img src="{p}assets/img/logo-light.png" alt="Atölye Döşeme" />
        <p>“{FIRMA['slogan']}”</p>
        <a class="footer__addr" href="{FIRMA['harita']}" target="_blank" rel="noopener">{FIRMA['adres_satir1']}<br />{FIRMA['adres_satir2']}</a>
      </div>
      <div class="footer__col">
        <h4>Hizmetler</h4>
{hz}
      </div>
      <div class="footer__col">
        <h4>Kurumsal</h4>
        <a href="{home}#surec">Nasıl Çalışırız</a>
        <a href="{home}#galeri">Çalışmalar</a>
        <a href="{home}#sss">SSS</a>
        <a href="{home}#iletisim">İletişim</a>
      </div>
      <div class="footer__col">
        <h4>Bize Ulaşın</h4>
        <a class="footer__contact" href="tel:{FIRMA['tel1_link']}"><span class="footer__ico">{PHONE_SVG}</span>{FIRMA['tel1']}</a>
        <a class="footer__contact" href="{FIRMA['harita']}" target="_blank" rel="noopener"><span class="footer__ico">{PIN_SVG}</span>Yol Tarifi</a>
        <a class="footer__contact" href="{FIRMA['instagram']}" target="_blank" rel="noopener"><span class="footer__ico">{IG_SVG}</span>Instagram</a>
      </div>
    </div>
    <div class="container footer__bottom">
      <span>© <span id="year"></span> {FIRMA['ad']} · Kayseri. Tüm hakları saklıdır.</span>
      <a class="credit" href="https://lookadscrea.com" target="_blank" rel="noopener" aria-label="Look Ads Digital Media &amp; Advertising">
        <span>Designed and Coded by</span>
        <img src="{p}assets/img/lookads.webp" alt="Look Ads Digital Media &amp; Advertising" width="60" height="38" loading="lazy" />
      </a>
    </div>
  </footer>

  <a class="wa-float" href="https://wa.me/{FIRMA['wa']}" target="_blank" rel="noopener" aria-label="WhatsApp ile yazın">{WA_SVG}</a>

  <script src="{p}assets/js/main.js"></script>
</body>
</html>
"""


def local_business_jsonld(p=""):
    data = {
        "@context": "https://schema.org",
        "@type": "HomeAndConstructionBusiness",
        "name": FIRMA["ad"],
        "alternateName": FIRMA["google_ad"],
        "slogan": FIRMA["slogan"],
        "telephone": FIRMA["tel1_link"],
        "url": SITE + "/",
        "logo": SITE + "/assets/img/logo.png",
        "image": SITE + "/assets/img/hero.webp",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "Osmanlı Mah. Işıldak Sk. No: 1/B",
            "addressLocality": "Melikgazi",
            "addressRegion": "Kayseri",
            "postalCode": "38150",
            "addressCountry": "TR",
        },
        "hasMap": FIRMA["harita"],
        "sameAs": [FIRMA["instagram"]],
        "openingHours": "Mo-Su 08:00-19:00",
        "areaServed": "Kayseri",
        "makesOffer": [{"@type": "Offer", "itemOffered": {"@type": "Service", "name": h["ad"]}} for h in HIZMETLER],
    }
    return '\n  <script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + "</script>"


def service_page(h):
    p, home = "../", "../index.html"
    wa_text = f"Merhaba, {h['ad']} hizmeti için ücretsiz keşif talep ediyorum."
    import urllib.parse
    wa = f"https://wa.me/{FIRMA['wa']}?text={urllib.parse.quote(wa_text)}"

    kapsam = "\n".join(f"            <li>{esc(k)}</li>" for k in h["kapsam"])
    nezaman = "\n".join(f'            <li class="sign reveal"><span>{i+1:02d}</span><p>{esc(n)}</p></li>' for i, n in enumerate(h["ne_zaman"]))
    paras = "\n".join(f"          <p>{esc(x)}</p>" for x in h["paragraflar"])
    faq = "\n".join(
        f'          <details class="faq__item reveal"{" open" if i == 0 else ""}>\n            <summary>{esc(q)}</summary>\n            <p>{esc(a)}</p>\n          </details>'
        for i, (q, a) in enumerate(h["sss"])
    )
    related = "\n".join(
        f'''          <a href="{r}.html" class="related__card reveal">
            <img src="{p}assets/img/{BY_SLUG[r]["gorsel"]}" alt="{esc(BY_SLUG[r]["ad"])}" loading="lazy" />
            <div><h3>{esc(BY_SLUG[r]["ad"])}</h3><span>İncele →</span></div>
          </a>''' for r in h["ilgili"]
    )
    steps = ["Evinizde Keşif", "Teslim Alma", "Atölyede İşlem", "Kalite Kontrol", "Kapınıza Teslimat"]
    mini = "\n".join(f'          <li><span>{i+1}</span>{s}</li>' for i, s in enumerate(steps))

    ld = {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": h["ad"],
        "serviceType": h["ad"],
        "areaServed": "Kayseri",
        "url": f"{SITE}/hizmetler/{h['slug']}",
        "image": f"{SITE}/assets/img/{h['gorsel']}",
        "provider": {"@type": "HomeAndConstructionBusiness", "name": FIRMA["ad"], "telephone": FIRMA["tel1_link"],
                      "address": {"@type": "PostalAddress", "streetAddress": "Osmanlı Mah. Işıldak Sk. No: 1/B", "addressLocality": "Melikgazi", "addressRegion": "Kayseri", "postalCode": "38150", "addressCountry": "TR"}},
    }
    faq_ld = {"@context": "https://schema.org", "@type": "FAQPage",
              "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in h["sss"]]}
    extra = ('\n  <script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>"
             + '\n  <script type="application/ld+json">' + json.dumps(faq_ld, ensure_ascii=False) + "</script>")

    body = f"""
  <main>
    <section class="page-hero">
      <div class="hero__bg" aria-hidden="true"><div class="hero__grid"></div><div class="hero__glow hero__glow--1"></div><div class="hero__glow hero__glow--2"></div></div>
      <div class="container page-hero__inner">
        <div class="page-hero__content reveal">
          <nav class="crumbs" aria-label="Sayfa yolu"><a href="{home}">Ana Sayfa</a><span>/</span><a href="{home}#hizmetler">Hizmetler</a><span>/</span><b>{esc(h['ad'])}</b></nav>
          <span class="eyebrow eyebrow--light"><i class="dot"></i> Kayseri · {esc(h['ad'])}</span>
          <h1 class="page-hero__title">{h['baslik_html']}</h1>
          <p class="hero__lead">{esc(h['giris'])}</p>
          <div class="hero__ctas">
            <a href="{wa}" target="_blank" rel="noopener" class="btn btn--gold btn--lg">{WA_SVG} Ücretsiz Keşif İste</a>
            <a href="tel:{FIRMA['tel1_link']}" class="btn btn--ghost btn--lg">{PHONE_SVG} {FIRMA['tel1']}</a>
          </div>
        </div>
        <div class="page-hero__visual reveal reveal--delay">
          <img src="{p}assets/img/{h['gorsel']}" alt="{esc(h['ad'])} - Atölye Döşeme Kayseri" />
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container detail">
        <div class="detail__text reveal">
          <span class="eyebrow">Hizmet Detayı</span>
          <h2 class="section__title">{esc(h['ad'])}</h2>
{paras}
        </div>
        <aside class="detail__box reveal">
          <h3>Bu hizmete neler dahil?</h3>
          <ul class="checklist">
{kapsam}
          </ul>
          <a href="{wa}" target="_blank" rel="noopener" class="btn btn--indigo btn--block">Fiyat Teklifi Al</a>
        </aside>
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">
        <div class="section__head reveal">
          <span class="eyebrow">Ne Zaman Gerekir?</span>
          <h2 class="section__title">Bu işaretleri <span class="text-indigo">görüyorsanız</span>.</h2>
        </div>
        <ul class="signs">
{nezaman}
        </ul>
      </div>
    </section>

    <section class="section section--dark section--tight">
      <div class="container">
        <div class="section__head section__head--light reveal">
          <span class="eyebrow eyebrow--light">Süreç</span>
          <h2 class="section__title">Kapınızdan çıkar, <span class="text-gold">yepyeni</span> döner.</h2>
        </div>
        <ol class="mini-steps reveal">
{mini}
        </ol>
      </div>
    </section>

    <section class="section">
      <div class="container faq-wrap">
        <div class="section__head reveal">
          <span class="eyebrow">Sıkça Sorulan Sorular</span>
          <h2 class="section__title">{esc(h['kisa'])} hakkında.</h2>
        </div>
        <div class="faq">
{faq}
        </div>
      </div>
    </section>

    <section class="section section--soft">
      <div class="container">
        <div class="section__head reveal">
          <span class="eyebrow">Diğer Hizmetler</span>
          <h2 class="section__title">Bunlar da <span class="text-indigo">ilginizi</span> çekebilir.</h2>
        </div>
        <div class="related">
{related}
        </div>
      </div>
    </section>

    <section class="cta-band">
      <div class="container cta-band__inner reveal">
        <div>
          <h2>Ücretsiz keşif için hemen ulaşın.</h2>
          <p>{FIRMA['adres_satir1']}, {FIRMA['adres_satir2']}</p>
        </div>
        <div class="cta-band__btns">
          <a href="{wa}" target="_blank" rel="noopener" class="btn btn--gold btn--lg">{WA_SVG} WhatsApp</a>
          <a href="tel:{FIRMA['tel1_link']}" class="btn btn--ghost btn--lg">{PHONE_SVG} Hemen Ara</a>
        </div>
      </div>
    </section>
  </main>
"""
    title = h["seo_baslik"]
    return head(title, h["seo_aciklama"], p, extra, f"hizmetler/{h['slug']}", h["gorsel"]) + header(p, home) + body + footer(p, home)


KVKK_HTML = """  <main>
    <section class="section"><div class="container legal">
      <h1>KVKK Aydınlatma Metni</h1>
      <p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca, teklif ve keşif talepleriniz kapsamında işlenen kişisel verilerinize ilişkin sizi bilgilendirmek amacıyla hazırlanmıştır.</p>
      <h2>Veri sorumlusu</h2>
      <p>Atölye Döşeme — Osmanlı Mah. Işıldak Sk. No: 1/B, 38150 Melikgazi / Kayseri. Telefon: 0530 642 69 99.</p>
      <h2>İşlenen veriler</h2>
      <p>Ad soyad, telefon numarası, mobilyaya ilişkin fotoğraflar, ölçü, model/kumaş tercihi ve formda yazdığınız açıklamalar.</p>
      <h2>İşleme amaçları ve hukuki sebep</h2>
      <p>Verileriniz; talebinizin değerlendirilmesi, fiyat teklifi hazırlanması, sizinle telefon veya WhatsApp üzerinden iletişim kurulması ve hizmetin yürütülmesi amaçlarıyla, sözleşmenin kurulması ve ifası ile açık rızanız hukuki sebeplerine dayanılarak işlenir.</p>
      <h2>Aktarım</h2>
      <p>Verileriniz satılmaz veya pazarlama amacıyla üçüncü kişilerle paylaşılmaz. Verilerin güvenli saklanması ve bildirim e-postalarının gönderilmesi için barındırma, veritabanı ve e-posta hizmeti sağlayıcıları (Cloudflare, Supabase, Resend) kullanılmaktadır; bu sağlayıcıların sunucuları yurt dışında bulunabilir. Formu göndererek bu aktarıma açık rıza vermiş olursunuz.</p>
      <h2>Saklama süresi</h2>
      <p>Verileriniz, talebin sonuçlanması ve yasal yükümlülüklerin gerektirdiği süre boyunca saklanır; sonrasında silinir veya anonim hale getirilir.</p>
      <h2>Haklarınız</h2>
      <p>KVKK’nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme ve itiraz etme haklarına sahipsiniz. Başvurularınızı yukarıdaki telefon veya adres üzerinden iletebilirsiniz.</p>
    </div></section>
  </main>
"""


def simple_page(title, desc, path, main, extra_head="", extra_body="", noindex=False):
    h = head(title, desc, "", extra_head, path)
    if noindex:
        h = h.replace("</head>", '  <meta name="robots" content="noindex" />\n</head>')
    return h + header("", "") + "\n" + main + footer("", "") + extra_body


def build():
    main = open(os.path.join(ROOT, "_kaynak", "anasayfa.html"), encoding="utf-8").read()
    index = (head("Atölye Döşeme | Kayseri Koltuk Döşeme, Mobilya Tamir ve Restorasyon",
                  "Kayseri'de koltuk döşeme, kumaş, sünger ve yay değişimi, köşe takımı yenileme, mobilya tamiri ve restorasyon. Ücretsiz keşif, adresten teslim alma ve teslimat.",
                  "", local_business_jsonld())
             + header("", "") + "\n" + main + footer("", ""))
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(index)

    os.makedirs(os.path.join(ROOT, "hizmetler"), exist_ok=True)
    for h in HIZMETLER:
        open(os.path.join(ROOT, "hizmetler", h["slug"] + ".html"), "w", encoding="utf-8").write(service_page(h))
    tmeta = f'\n  <meta name="turnstile-sitekey" content="{TURNSTILE_SITEKEY}" />'
    teklif_main = open(os.path.join(ROOT, "_kaynak", "teklif.html"), encoding="utf-8").read()
    open(os.path.join(ROOT, "teklif-al.html"), "w", encoding="utf-8").write(simple_page(
        "Ücretsiz Teklif Al | Atölye Döşeme Kayseri",
        "Mobilyanızın fotoğrafını gönderin, Kayseri Atölye Döşeme'den ücretsiz fiyat teklifi alın.",
        "teklif-al", teklif_main, tmeta, '\n  <script src="assets/js/teklif.js"></script>'))
    open(os.path.join(ROOT, "kvkk.html"), "w", encoding="utf-8").write(simple_page(
        "KVKK Aydınlatma Metni | Atölye Döşeme", "Atölye Döşeme KVKK aydınlatma metni.", "kvkk", KVKK_HTML))
    # sitemap.xml + robots.txt
    import datetime
    today = datetime.date.today().isoformat()
    urls = [(SITE + "/", "1.0"), (SITE + "/teklif-al", "0.9")] + [(f"{SITE}/hizmetler/{h['slug']}", "0.8") for h in HIZMETLER]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sm += "".join(f"  <url><loc>{u}</loc><lastmod>{today}</lastmod><priority>{pr}</priority></url>\n" for u, pr in urls)
    sm += "</urlset>\n"
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write(sm)
    open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8").write(
        f"User-agent: *\nAllow: /\nDisallow: /_kaynak/\nDisallow: /yonetim\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n")
    print("Oluşturuldu: index.html +", len(HIZMETLER), "hizmet sayfası + sitemap.xml + robots.txt")


if __name__ == "__main__":
    build()
