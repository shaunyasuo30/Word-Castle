# Word Castle · Kế hoạch nâng cấp đồ họa 3D

**Phạm vi** — Three.js trên trình duyệt máy tính, đối chiếu với `c6e9273`. Đây là phần hình ảnh trong [kế hoạch chung](IMPROVEMENT_PLAN.md). Các ước tính bên dưới có phần trùng với đợt 1, 3 và 4 của kế hoạch chung.

## 1. Hướng mỹ thuật

Giữ phong cách hoạt hình khối đa giác của Word Castle. Hình dung một lâu đài đồ chơi đặt giữa thung lũng, với đá vát cạnh, mái ngói xanh, cờ vải đỏ và giáp đồng bắt sáng. Rồng có dáng mạnh, cặp mắt dễ thấy và màng cánh mỏng sáng lên khi bay qua mặt trời.

Trong một khung hình, mắt người chơi cần tìm được **ô đang gõ**, sau đó là **mặt rồng**, rồi đến **hiệp sĩ và thành**. Hạ độ tương phản của núi, tháp xa và mặt nước. Dành màu sáng nhất cho ô chữ hiện tại, mắt rồng và khoảnh khắc va chạm ngắn.

| Thành phần | Ban ngày | Ban đêm |
|---|---|---|
| Nền xa | Xanh lam nhạt, sương ấm ở chân núi | Chàm, quầng trăng lạnh, cực quang dịu |
| Tường và hiệp sĩ | Đá kem, bóng xanh xám, đồng vàng | Đá tím xám, viền trăng xanh, ánh đuốc cam |
| Rồng mẫu | Vảy ngọc lục, bụng vàng nhạt, sừng ngà | Giữ màu nhận diện, viền lạnh và mắt hổ phách |
| Bảng chữ | Nền chàm, chữ đậm, ô hiện tại vàng | Giữ tương phản, giảm vùng sáng lan quanh bảng |

**Giới hạn thiết kế.** Giữ luật một từ một rồng, thời điểm xác nhận chữ khi đạn chạm, số mạng, điểm và ưu tiên giọng đọc. Giữ camera ổn định lúc gõ. Khói, chớp sáng, rung và cánh rồng phải chừa vùng đọc. Dùng chung tạo hình cho trang chủ và màn chơi.

## 2. Thứ tự thực hiện

Ước tính cho một người, gồm kiểm thử và chỉnh hình trên trình duyệt. Giả định tiếp tục dựng hình bằng mã và dùng lại tài nguyên hiện có.

| Đợt | Sản phẩm cần xem được | Ngày công |
|---|---|---:|
| 0 | Bộ ảnh, đoạn chơi và mốc hiệu năng trước khi sửa | 0,5–1 |
| 1 | Một cảnh hoàn chỉnh ngày và đêm với rồng ngọc lục, hiệp sĩ, thành và bảng chữ | 2–3 |
| 2 | Rồng có chuyển động mới, hiệp sĩ phản ứng tự nhiên | 3–4 |
| 3 | Hiệu ứng trúng đòn, hạ rồng, phá thành và rung tách khỏi bảng chữ | 2–3 |
| 4 | Chất lượng tự động, kiểm tra máy yếu, hoàn thiện trang chủ | 1,5–2 |
| 5 | Tùy chọn sau khi đo lại, gồm đèo tuyết và một rồng cuối màn | 3–5 |

**Bản xem thử đầu tiên** sau 2,5–4 ngày. **Bản nâng cấp cảnh chính** khoảng 9–13 ngày. Màn mới và rồng cuối màn đưa tổng dự kiến lên 12–18 ngày. Chốt hướng ánh sáng ở đợt 1 trước khi nhân rộng sang các biến thể.

## 3. Công việc và tiêu chí nghiệm thu

### Đợt 0 · Tạo mốc so sánh

- Dùng dữ liệu cố định trong chế độ phát triển để đặt rồng ở trái, giữa và phải. Giữ nguyên góc camera, kích thước cửa sổ và thời điểm lấy ảnh giữa hai bản. Không ghi ván thử vào lịch sử học tập.
- Chụp ngày và đêm cho sáu tình huống trong bảng kiểm cuối tài liệu. Quay một đoạn gõ nhanh và một đoạn phá thành để xem tốc độ vỗ cánh, thời gian chớp sáng và nhịp rơi của gạch.
- Trên bản build, đo riêng trang chủ, lúc bay và lúc phá thành. Ghi trình duyệt, GPU, độ phân giải, DPR, FPS trung vị, thời gian khung hình p95, số lần vẽ, số tam giác và lượng geometry, texture đang giữ. Đo lại cùng cấu hình sau mỗi đợt.

**Đạt khi** có ảnh và số đo tái hiện được trên ít nhất một máy. Ghi rõ cấu hình còn thiếu. Mọi chỉ tiêu hiệu năng bên dưới là mục tiêu đề xuất.

### Đợt 1 · Ánh sáng, chiều sâu và bảng chữ

1. [GameScene.tsx](src/game3d/GameScene.tsx) và [Atmosphere.tsx](src/game3d/Atmosphere.tsx) — gom thông số màu, cường độ, hướng sáng và sương theo chủ đề. Thống nhất hướng bóng với mặt trời hoặc mặt trăng. Tạo viền sáng mỏng cho cánh và vai hiệp sĩ. Giảm độ sáng mặt nước ngay sau rồng.
2. [RoyalCastle.tsx](src/game3d/RoyalCastle.tsx) — vát cạnh đá tiền cảnh, thêm khe tối và vài biến thể màu. Dùng bóng tiếp xúc mềm dưới chân hiệp sĩ, bệ và chân tháp. Giữ nền xa gộp hình học. Thử bóng động giới hạn ở tiền cảnh nếu số đo cho phép.
3. [characters.ts](src/game3d/characters.ts) và [Cannon.tsx](src/game3d/Cannon.tsx) — thử vật liệu có độ nhám riêng trên giáp, viền đồng và ngọc. Giữ màu vảy đổi được theo từng lượt. So sánh chi phí khi tách nhóm vật liệu vì các bộ phận hiện được gộp theo màu đỉnh.
4. [board.ts](src/game3d/board.ts) — giữ chữ không chịu ảnh hưởng của ánh sáng cảnh. Phân biệt ô đang nhập bằng con trỏ, chữ đúng bằng dấu xác nhận nhỏ, chữ sai bằng viền và biểu tượng. Kiểm tra các cặp I/L, O/Q, U/V và đủ 26 chữ.

**Đạt khi** thấy rõ chân nhân vật đặt trên thành, mặt rồng tách khỏi núi, bảng chữ dài 14 ký tự không bị cắt, và vẫn phân biệt trạng thái ô khi xem ảnh thang xám. Kiểm tra cả lúc nền được lưu tạm trên GPU chậm.

### Đợt 2 · Rồng và hiệp sĩ

- [Actors.tsx](src/game3d/Actors.tsx) — bổ sung nhịp lượn xen giữa các lần đập cánh. Vai dẫn chuyển động, khuỷu gập khi kéo cánh lên, cổ tay và đầu cánh đi sau. Ngực nhô lên sau cú đập xuống, cổ giữ đầu ổn định, đuôi uốn trễ dần. Chuyển mượt giữa bay, trúng đòn, lấy hơi, phun lửa và rút lui.
- [characters.ts](src/game3d/characters.ts) — ưu tiên hình dáng dễ nhận ở kích thước thật. Thêm gờ mắt, sống lưng, viền màng cánh và chóp đuôi. Sau khi duyệt rồng mẫu, làm thêm hai dáng sừng và cánh để phân biệt rồng từ xa.
- [Cannon.tsx](src/game3d/Cannon.tsx) — bổ sung chuyển động áo choàng, lông mũ và tư thế chống chân. Giữ hai bàn tay bám điểm điều khiển ở các góc xoay. Kiểm tra bàn chân và phần thành còn lại sau hai lần mất mạng.
- Giữ [dragonFlight.ts](src/game/dragonFlight.ts) làm nguồn tọa độ mục tiêu. Chuyển động trang trí phải khớp vị trí va chạm. Dùng vị trí hàm đã chiếu lên màn hình cho luồng lửa.

**Đạt khi** không thấy cánh xuyên đầu, đuôi gãy khúc hoặc tay rời điểm bám ở góc trái, giữa và phải. Tạm dừng rồi tiếp tục không giật tư thế. Rồng bị thương vẫn bay đến khi hết chữ.

### Đợt 3 · Va chạm và thành bị phá

| Sự kiện | Chuyển động và hiệu ứng | Dấu hiệu cần giữ |
|---|---|---|
| Gõ liên tiếp | Vệt lửa thuôn, tia lửa tách khỏi đuôi, khói trôi khỏi vị trí cũ | Nhìn được chữ trên viên đang bay |
| Trúng chữ đúng | Vảy lóe vàng cục bộ, đầu giật nhẹ, vài tia sáng tỏa ra | Mất đúng một vạch máu |
| Gõ sai | Vòng đỏ ngắn và mảnh sáng lệch sang bên | Không làm rồng có vẻ sắp chết |
| Chữ cuối | Cánh cụp, thân nghiêng và tan thành mảnh sáng theo nhịp hiện có | Đủ thời gian nhìn từ hoàn chỉnh và nghĩa |
| Rồng phá thành | Cổ sáng dần, hàm mở, luồng lửa chạm đá, gạch bung ra rồi bụi bốc lên | Rồng rời đi còn sống, vết vỡ còn đến cuối ván |

- [magic.ts](src/game3d/magic.ts) và [Battle.tsx](src/game3d/Battle.tsx) — giữ cách vẽ nhiều hạt cùng loại bằng instancing. Thêm quầng sáng cục bộ, khói chuyển từ cam sang xám, gạch lớn rơi theo quỹ đạo riêng và than hồng tắt dần. Giới hạn mật độ khi nhiều va chạm chồng nhau.
- [GameScene.tsx](src/game3d/GameScene.tsx) — hiện rung bằng biến đổi toàn bộ canvas nên ô chữ cũng rung. Chuyển rung sang nhóm cảnh và diễn viên, giữ bảng chữ cố định. Kiểm tra mép khung khi nền dùng ảnh lưu tạm. Thêm tùy chọn tắt rung riêng.
- Đồng bộ vết vỡ với sự kiện phá thành và mốc `BREACH_DELAY` trong [config.ts](src/game/config.ts). Giữ nguyên thời điểm phát âm thanh. Khi giảm chuyển động, dùng thay đổi màu và trạng thái tường thay cho chớp mạnh, mưa mảnh vỡ và rung.

**Đạt khi** gõ nhanh 10 chữ vẫn nhận ra từng phản hồi, hai lần mất mạng để lại hai vị trí vỡ riêng, và tạm dừng giữa luồng lửa không gây vỡ lặp. Không để lửa hoặc khói che nút nghe.

### Đợt 4 · Chất lượng theo máy và trang chủ

| Chế độ | Xử lý đề xuất |
|---|---|
| Tiết kiệm | DPR 1, nền lưu tạm, bóng tiếp xúc, khoảng 40% hạt trang trí |
| Tự động | Mặc định. Theo dõi thời gian vẽ, giảm hạt rồi giảm DPR, cuối cùng lưu tạm nền. Chỉ nâng lại sau một quãng ổn định |
| Cao | DPR tối đa 1,5 như hiện tại, đủ mật độ hạt, thử bóng động gần nhân vật nếu đạt chỉ tiêu |

- Tích hợp với [sessionLoop.ts](src/game/sessionLoop.ts) để tránh hai cơ chế cùng đổi chất lượng. Đo riêng số khung thật sự vẽ và số lần cập nhật mô phỏng. Không đổi tốc độ rồng, cách nhận phím hoặc thời gian chơi theo chất lượng hình ảnh.
- [CastlePreview.tsx](src/components/CastlePreview.tsx) — dùng cùng rồng và ánh sáng, duy trì giới hạn 30 FPS, dừng khi khuất hoặc tab ẩn. Kiểm tra cánh không bị khung vòm cắt khi đổi kích thước cửa sổ.
- Đồng bộ màu viền, biểu tượng và vật liệu trên các trang chọn bộ, kho từ, thống kê. Giữ nền nhẹ ở trang có nhiều chữ. Tải cảnh 3D khi cần.

**Mục tiêu 1080p** theo kế hoạch chung là 60 FPS trung vị và p95 dưới 22 ms trên GPU rời, 30 FPS và p95 dưới 40 ms ở mức Tiết kiệm trên GPU tích hợp. Chạy mỗi cảnh 60 giây sau khi tải xong, lặp ba lần. Kiểm tra sau 10 lần chơi lại không có xu hướng tăng liên tục số geometry và texture. Nếu không đạt, giảm hiệu ứng phụ trước khi giảm nét chữ.

### Đợt 5 · Mở rộng sau khi cảnh chính đạt yêu cầu

- Thử một bản đồ **Đèo tuyết** với mái phủ tuyết, nước băng, đỉnh núi xanh lạnh và tuyết phía sau vùng gõ. Tách cấu hình bản đồ khỏi chế độ ngày và đêm.
- Thử **rồng cuối màn** với sừng vương miện, cánh rách nhẹ, vảy phát sáng theo nhịp thở. Giữ từ cuối và luật gõ cũ. Không kéo dài thời gian vào lượt hay che giọng đọc.
- Đánh giá chi phí trước khi mở rộng sang núi lửa hoặc mô hình GLB có bộ xương. Chỉ thay mô hình nếu bản dựng thử cho chuyển động tốt hơn ở kích thước chơi thật và đạt ngân sách hiệu năng.

## Kết quả lượt đầu ngày 15/12/2026

Chạy `npm run graphics`, mở [phòng thử đồ họa](http://127.0.0.1:5194/graphics.html) và chọn cảnh. Dùng **Lưu mốc** khi dừng đo, sau đó **Xem mốc** để so với khung hiện tại. Ảnh chỉ tồn tại trong phiên của tab, tách theo cảnh, ngày đêm và chế độ lưu nền. Chạy lại lệnh sau khi sửa mã để tạo bản thử mới. Trang này không lưu lịch sử chơi.

Đo cảnh **Gõ nhanh** ban ngày, vẽ nền liên tục, trong trình duyệt tích hợp, vùng render 1600 × 787. Bỏ giây đầu, lấy FPS từ trung vị thời gian khung hình. Cảnh cố định trạng thái trận đấu, có chuyển động nhân vật và nước.

| Phiên bản | Mẫu | FPS trung vị | p95 thời gian khung hình | Lần vẽ | Tam giác |
|---|---:|---:|---:|---:|---:|
| Trước | 346 | 72 | 21,8 ms | 63 | 64.988 |
| Sau | 2.577 | 72 | 21,0 ms | 52 | 74.518 |

Gộp khối tường giảm số lần vẽ, cạnh vát tăng số tam giác. Các lượt đo có độ dài khác nhau nên chưa thể kết luận hiệu năng tăng. Còn cần quay trận thực và đo đủ 60 giây ở 1080p trên GPU tích hợp và GPU rời.

## Đợt 2 · Bản rồng mẫu và hiệp sĩ

- [motion.ts](src/game3d/motion.ts) điều khiển nhịp vỗ, lượn, lấy hơi và gập cánh theo đồng hồ trận đấu. Cánh và đuôi luôn tính lại từ hình dạng gốc, tránh tích lũy sai số sau khi tạm dừng.
- Trong phòng thử, chọn **Trái**, **Giữa** hoặc **Phải** để xem hiệp sĩ khi hai đoạn tường phía trái đã vỡ. Kéo thanh thời điểm từ 0 đến 5 giây để so sánh tư thế. Thanh này chỉ thay đổi thời gian hoạt ảnh, trạng thái trận đấu vẫn do cảnh mẫu quyết định.
- Đã xem lại tư thế ở ba góc và cảnh **Phá thành** tại giây 1. Đã mở rộng bệ dưới chân và chia góc xoay giữa cổ và thân để giữ cánh phía xa trong tầm nhìn.
- Cảnh **Gõ nhanh** trên máy chủ phát triển có 47 lần vẽ, 75.210 tam giác. Lượt thử ngắn 254 mẫu ở 1600 × 787 đạt trung vị 72 FPS, p95 20,9 ms. Cần đo lại trên bản phát hành trước khi so sánh hiệu năng.
- Hai biến thể sừng và cánh chờ duyệt mẫu. Đợt 3 tiếp tục với hiệu ứng va chạm và phá thành.

## Đợt 3 · Phản hồi khi gõ và phá thành

- Phòng thử có bốn cảnh chạy theo đồng hồ của game. Chọn **Trúng đòn** để xem vảy sáng ở 0,25 giây, **Tan biến** ở 0,9 giây, **Vỡ tường** ở 0,4–0,6 giây hoặc **10 chữ** để phát lại chuỗi gõ. Kéo thanh thời gian khi dừng đo, hoặc chọn **Đo FPS** để xem các cảnh này lặp lại. Vị trí hạt ngẫu nhiên có thể khác giữa các lần chạy.
- Mốc phá tường và âm thanh vẫn do GameEngine quyết định. Kiểm tra thêm với **Lưu nền** và **Giảm chuyển động**. Nút rung trong thanh điều khiển lưu lựa chọn ở trình duyệt, độc lập với âm lượng.
- Đã kiểm tra trực quan ban ngày và ban đêm, vết vỡ thứ hai, chữ hoàn chỉnh khi rồng tan và quầng sáng ở hàm. Kiểm thử tự động bao gồm nhập 10 chữ liên tục, tạm dừng giữa luồng lửa và giới hạn số hạt sáng.

## Đợt 4 · Cách vận hành và đo hiệu năng

Trong thanh dưới của trận đấu, chọn **Đồ họa**. Trình duyệt lưu lựa chọn trên máy. Chuyển chế độ không tạo lại ván, không đổi tốc độ bay và không thay đổi hàng đợi chữ.

| Lựa chọn | Mật độ hạt phụ | DPR tối đa | Nền |
|---|---:|---:|---|
| Cao | 100% | 1,5 | Động |
| Tự động | 100%, 65%, rồi 40% | 1,5 rồi 1 | Lưu khi vẫn còn chậm |
| Tiết kiệm | 40% | 1 | Lưu từ đầu |

[Bộ điều chỉnh](src/game/quality.ts) lấy mẫu khoảng thời gian sau mỗi lần vẽ, bỏ qua tab ẩn và lúc tạm dừng. Mỗi khi thời gian tích lũy ở các khung chậm vượt ngưỡng 450 ms, giảm một bậc. Khung nhanh trừ dần thời gian tích lũy. Cần khoảng 10 giây ổn định để tăng lại một bậc. Tiết kiệm hướng tới 30 lần vẽ mỗi giây và ưu tiên phản hồi ngay khi có thay đổi quan trọng. Logic game vẫn cập nhật theo từng nhịp trình duyệt.

Trang chủ giới hạn hoạt cảnh ở 30 FPS và ngừng yêu cầu khung mới khi khuất. Trang chọn bộ, kho từ và thống kê không chạy hoạt cảnh 3D. Nút chơi lại lấy bộ gần nhất còn tồn tại và còn từ trong dữ liệu học trên máy.

### Đo lại trên máy khác

Chạy `npm run graphics`, mở [phòng thử](http://127.0.0.1:5194/graphics.html), chọn chế độ cạnh nút **3 × 60 s** rồi bấm nút này. Để tab ở phía trước, giữ nguyên kích thước cửa sổ và không mở thêm game. Xem kích thước vùng vẽ thực tế trên dòng kết quả vì Tự động có thể giảm DPR. Phép đo dùng vòng lặp trận đấu, lặp từ 10 chữ với lệnh gõ đã xếp hàng, không ghi lịch sử hay phát âm thanh. Số hình học và texture là bộ đếm của Three.js, không đo toàn bộ bộ nhớ GPU.

### Số đo trong trình duyệt tích hợp ngày 15/12/2026

Cảnh ban ngày 1920 × 1080, ba lượt liên tiếp 60 giây mỗi chế độ, sau 1,5 giây khởi động. FPS tính từ trung vị khoảng cách giữa các lần vẽ, p95 tính bằng mili giây. Cùng một môi trường, chưa phân loại GPU.

| Chế độ | FPS theo lượt | p95 theo lượt | Ván đã xong | Hình học / texture đầu và cuối |
|---|---|---|---:|---|
| Tự động | 63 / 62 / 62 | 23,6 / 24,2 / 24,5 | 51 | 47 / 0 |
| Tiết kiệm | 35 / 35 / 35 | 35,9 / 37,7 / 38,9 | 53 | 47 / 1 |

Tự động đạt mục tiêu trung vị, p95 vẫn cao hơn 22 ms. Lượt này đo trước khi giới hạn vùng cập nhật dữ liệu hạt trên GPU. Tiết kiệm đo trên bản cuối sau khi sửa lịch vẽ phản hồi nhanh. Phép đo Tiết kiệm ban đầu đạt 29 FPS và p95 47,8 ms ở lượt đầu. Các số liệu chỉ đại diện cho kịch bản gõ 10 chữ. Chưa xác nhận riêng trên GPU tích hợp và GPU rời, chưa bật thêm bóng động.

## Đợt 5 · Đèo tuyết và rồng vương miện

Chọn **Thung lũng** hoặc **Đèo tuyết** trước khi bắt đầu ván. Thung lũng là mặc định. Trình duyệt ghi nhớ bản đồ cho cả trang chủ và lần chơi sau. Chuyển ngày đêm không làm đổi bản đồ. Ở Đèo tuyết, 540 bông tuyết dùng chung một lần vẽ, giảm còn 216 ở mật độ 40%. Chế độ giảm chuyển động giữ tuyết đứng yên và cố định ánh sáng trên vảy.

Rồng vương miện tím xuất hiện ở từ cuối của bộ đang luyện, kể cả bộ một từ. Sừng, ngọc và màng cánh dùng chuyển động của bộ phận tương ứng. Số chữ, vị trí va chạm, nhịp đọc, thời gian bay và điều kiện thắng vẫn do game hiện tại quyết định.

Mở phòng thử bằng `npm run graphics`, chọn bản đồ và bật **Rồng cuối**. Dùng **Rồng xa**, **14 chữ**, **Vỡ tường** và **Tan biến** để kiểm tra khả năng đọc. Phép đo **3 × 60 s** cũng dùng bản đồ và loại rồng đã chọn.

| Cảnh Gõ nhanh ban ngày, 1600 × 787 | Lần vẽ | Tam giác |
|---|---:|---:|
| Thung lũng, rồng thường | 47 | 71.914 |
| Đèo tuyết, rồng thường | 48 | 76.794 |
| Đèo tuyết, rồng vương miện | 48 | 77.750 |
| Đèo tuyết, rồng vương miện, sau khi lưu nền | 36 | 25.232 |

Số liệu nền lưu chỉ gồm khung sau khi tạo bộ đệm. Đợt này tiếp tục dùng mô hình Three.js hiện tại. Bản đồ núi lửa và mô hình GLB có bộ xương nằm ngoài bản thử.

Ngày 16/12/2026, lượt đầu với Đèo tuyết và rồng cuối, ban ngày, Tự động, 1920 × 1080 đạt trung vị 57 FPS và p95 32,2 ms trên 3.016 khung trong 60 giây. Hai lượt tiếp theo bị gián đoạn với p95 trên 1.000 ms. Tab mới cũng cập nhật chậm ở cả Đèo tuyết lẫn Thung lũng. Chưa xác định nguyên nhân và chưa đủ ba lượt ổn định để kết luận về hiệu năng. Cần đo lại trên máy chơi thực tế trước khi tăng độ phức tạp mô hình.

## 4. Bảng kiểm trước khi duyệt

| Cảnh | Lỗi cần tìm |
|---|---|
| Trang chủ, dừng và phát lại | Cắt cánh, nhảy tư thế, vẫn vẽ khi đã ẩn |
| Rồng ở xa, từ ngắn | Mất nét mắt, rồng lẫn nền, thanh máu thiếu tương phản |
| Rồng sát thành, từ 14 chữ | Tràn bảng, cánh che chữ, hiệp sĩ chồng lên nút |
| Gõ nhanh, đúng xen sai | Chớp trắng kéo dài, đạn mất vệt, phản hồi sai màu |
| Hạ rồng | Nổ sớm, chữ hoặc nghĩa biến mất, khói che lượt sau |
| Phá thành hai lần rồi tạm dừng | Vết vỡ bị mất, rung bảng chữ, vị trí lửa lệch miệng |

Thử ở 1280×720, 1366×768, 1920×1080 và màn hình siêu rộng, cả ngày và đêm. Kiểm tra chế độ toàn màn hình và giảm chuyển động. Chạy `npm test` và `npm run build` sau mỗi đợt sửa mã. So sánh cùng kịch bản trong [session.test.ts](src/game/session.test.ts) và mở rộng [magic.test.ts](src/game3d/magic.test.ts) cho giới hạn hạt và trường hợp giảm chuyển động.

**Việc đầu tiên khi triển khai** là chụp cảnh gốc và dựng thử duy nhất một cảnh rồng ngọc lục trên thành với ánh sáng mới. So sánh hai ảnh cùng góc máy và số đo trước khi duyệt làm thêm rồng hoặc bản đồ.
