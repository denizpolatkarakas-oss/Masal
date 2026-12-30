# Masal'ın Dünyası — Güvenlik Şartnamesi (Phase 0 TDD)

## 1. Veri Değişmezleri (Data Invariants)
1. **Yayın Kontrolü**: Ziyaretçiler yalnızca `published == true` olan masalları (`stories`) ve bu masallara bağlı sayfaları (`stories/{storyId}/pages`) okuyabilir. Taslak masallar ve sayfaları yalnızca yetkili yöneticilere açıktır.
2. **Aile Gizliliği**: `familyPhotos` koleksiyonu hiçbir ziyaretçiye veya sıradan giriş yapmış kullanıcıya açık değildir. `get`, `list`, `create`, `update`, `delete` işlemleri yalnızca `isAdmin()` için izinlidir.
3. **Doğrulanmış E-posta Zorunluluğu**: Yönetici kontrollerinde `request.auth.token.email_verified == true` koşulu mutlaka aranır; doğrulanmamış e-postalar hiçbir yetkiye sahip olamaz.
4. **Değişmez Alanlar (Immutability)**: `ownerId`, `createdAt` ve sayfalardaki `storyId` alanları oluşturulduktan sonra değiştirilemez.
5. **Sunucu Zaman Damgası**: Oluşturma sırasında `createdAt == request.time` ve `updatedAt == request.time`; güncelleme sırasında `updatedAt == request.time` zorunludur.
6. **Gölge Alan ve Boyut Koruması**: Tüm `create` işlemleri `keys().hasAll(...) && keys().hasOnly(...)` ile kilitlidir. Tüm `update` işlemleri `isValid[Entity](incoming())` ile başlar ve `affectedKeys().hasOnly(...)` kullanır. Tüm metin alanları ve doküman kimlikleri boyut ve regex sınırlarına sahiptir.
7. **Kendi Kendine Yetki Yükseltme Yasağı**: `/admins/{userId}` koleksiyonuna yalnızca süper yönetici e-postası (doğrulanmış) yazabilir.

## 2. The "Dirty Dozen" Saldırı Senaryoları
1. **Taslak Masal Sızıntısı**: Ziyaretçi `published == false` bir masalı `get` ile okumaya çalışır -> `PERMISSION_DENIED`.
2. **Taslak Masal Listeleme**: Ziyaretçi `stories` koleksiyonunu `where('published', '==', true)` olmadan `list` etmeye çalışır -> `PERMISSION_DENIED`.
3. **Aile Fotoğrafı İzinsiz Okuma**: Oturum açmamış veya yetkisiz kullanıcı `familyPhotos` dokümanını `get`/`list` etmeye çalışır -> `PERMISSION_DENIED`.
4. **Aile Fotoğrafı İzinsiz Yükleme**: Yetkisiz kullanıcı `familyPhotos` içine yeni anı eklemeye çalışır -> `PERMISSION_DENIED`.
5. **E-posta Sahteciliği (Email Spoofing)**: `email: 'denizpolatkarakas@gmail.com'` ancak `email_verified: false` olan token ile yönetici işlemi denenir -> `PERMISSION_DENIED`.
6. **Kendi Kendine Admin Atama**: Sıradan kullanıcı `/admins/{kendiUid}` dokümanı oluşturmayı dener -> `PERMISSION_DENIED`.
7. **Gölge Alan Enjeksiyonu (Shadow Update)**: Yönetici geçerli bir masal güncellemesinde ekstra `isFeaturedHack: true` alanı ekler -> `PERMISSION_DENIED`.
8. **Kimlik Sahteciliği (Owner Spoofing)**: Yeni masal oluştururken `ownerId` alanı başka bir UID olarak gönderilir -> `PERMISSION_DENIED`.
9. **Değişmez Alan Değişikliği**: Güncelleme sırasında `createdAt` veya `ownerId` değiştirilmeye çalışılır -> `PERMISSION_DENIED`.
10. **ID Zehirleme (Path Variable Poisoning)**: Doküman kimliğinde boşluk veya özel karakter (`story!!bad`) kullanılır -> `PERMISSION_DENIED`.
11. **Değer Zehirleme (Value Poisoning)**: `description` alanına 600 karakteri aşan (örn. 5000 karakter) metin veya sayısal tip gönderilir -> `PERMISSION_DENIED`.
12. **Yetim Sayfa Oluşturma (Orphan Page Write)**: Var olmayan bir `storyId` altında `pages` dokümanı oluşturulmaya çalışılır -> `PERMISSION_DENIED`.
