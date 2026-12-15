# Word Castle · Kế hoạch cải tiến sau bản 3D

Xem [kế hoạch đồ họa 3D](GRAPHICS_PLAN.md) để triển khai phần hình ảnh của các đợt 1, 3 và 4.

**Mốc đối chiếu** là commit `c6e9273` trên `master`, 83 bài kiểm thử đã đạt ở lần chạy gần nhất. Kế hoạch này thay thế danh sách việc cũ lập cho `9a26c74`. [Kế hoạch Three.js ban đầu](THREEJS_PLAN.md) lưu bối cảnh chuyển đổi.

**Đích của bản tiếp theo** là một ván 10 từ dễ bắt đầu, nghe rõ từng từ, chạy ổn định trên máy tính và kết thúc bằng một danh sách ôn đúng lỗi vừa mắc. Người chơi có thể luyện tiếp phần còn lại của bộ dài mà không phải bắt đầu lại.

## Những gì cần giữ

- Web máy tính, bàn phím và chuột, Three.js và WebGL 2. Duy trì giao diện ngày và đêm, toàn màn hình, giảm chuyển động và khôi phục cảnh khi mất WebGL.
- Mỗi từ gắn với một con rồng. Đạn chạm mục tiêu mới tính chữ. Chữ sai ngắt combo, không làm rồng mất máu. Chỉ hoàn thành cả từ mới hạ rồng.
- Bắt đầu với 3 mạng. Mỗi lần thành bị phá mất đúng 1 mạng. Hết danh sách của ván và còn 1–3 mạng là thắng. Mất mạng thứ ba là thua dù vẫn còn từ. Giữ điểm cơ bản và thưởng combo trong [scoring.ts](src/game/scoring.ts).
- Giọng đọc có ưu tiên cao nhất. Giữ Space, Shift + Space và F2. Giữ nguyên dữ liệu học tập trên máy khi nâng cấp.

## Thứ tự triển khai đề xuất

Ước tính cho một người phát triển, tính theo ngày làm việc, có kiểm thử. Đây là dự toán ban đầu. Cần đo trên máy thật trước khi chốt phần đồ họa.

| Đợt | Kết quả có thể chơi thử | Ước tính | Điều kiện bắt đầu |
|---|---|---:|---|
| 1 | Ôn đúng từ và có mốc đo tốc độ, âm thanh | 3–4 ngày | Bản hiện tại |
| 2 | Chơi ván ngắn, lưu tiến độ, chuyển thẳng sang ôn | 4–5 ngày | Bộ lọc từ và dữ liệu cũ đã được kiểm tra |
| 3 | Nghe rõ, nhịp chơi ổn định, tùy chỉnh chất lượng 3D | 4–6 ngày | Có số đo đợt 1, có thể làm song song với đợt 2 nếu thêm người |
| 4 | Màn chơi có chủ đề và rồng cuối màn | 4–6 ngày | Đợt 2 và 3 đạt yêu cầu |

**Mốc phát hành đầu tiên** sau đợt 1 và 2, khoảng 7–9 ngày. **Toàn bộ kế hoạch** khoảng 15–21 ngày nếu làm tuần tự, chưa tính dựng nhân vật bên ngoài Three.js hay triển khai máy chủ.

## Đợt 1 · Chọn đúng bài và đo bản hiện tại

### 1.1 Từ yếu, ôn lại và kết quả

- [practice.ts](src/game/practice.ts) hiện sắp xếp rồi lấy tối đa 20 từ, kể cả từ có điểm yếu bằng 0. Lọc trước khi xếp hạng. “Ôn lại” chỉ lấy từ sai hoặc bỏ lỡ trong 10 ván gần nhất của đúng bộ. Không tự chuyển sang danh sách khác khi rỗng.
- [GamePage.tsx](src/components/GamePage.tsx) hiện số từ phù hợp cho mỗi lựa chọn. Khi không có từ, giải thích và cho chọn “Tất cả từ”. Khóa bắt đầu ván rỗng để tránh chiến thắng không có lượt chơi.
- Dùng chung một hàm phân loại với [StatisticsPage.tsx](src/components/StatisticsPage.tsx). Đề xuất coi từ cần ôn khi vừa sai hoặc bỏ lỡ, đưa ra khỏi nhóm sau 3 lần hoàn hảo liên tiếp. Từ yếu và từ thành thạo loại trừ nhau. Giữ số lỗi lịch sử. Tách rõ “Ôn lại” theo lịch sử gần đây và “Từ yếu” theo trạng thái hiện tại.
- Tách “Độ chính xác khi gõ” và “Từ đã hoàn thành / từ đã gặp”. Nếu chưa gõ phím nào, hiện dấu gạch ngang cho độ chính xác và giữ số từ bỏ lỡ. Hiển thị riêng số từ chưa gặp nếu thua sớm.

**Nghiệm thu** với bộ mới, bộ 50 từ chỉ có 2 từ yếu, bộ hơn 20 từ yếu và lịch sử không có lỗi. Bỏ lỡ CAT, gõ đúng DOG thì kết quả là thắng với 2 mạng, đúng 100% phím và hoàn thành 1/2 từ. Nút ôn sau ván chỉ đưa CAT vào bài mới.

### 1.2 Bảo toàn tiến độ

- Trong [VocabularyPage.tsx](src/components/VocabularyPage.tsx), cấp ID mới khi thay đổi cách viết sau chuẩn hóa. Giữ ID khi chỉ sửa nghĩa hoặc hoa thường. Dữ liệu ván cũ vẫn hiển thị từ cũ.
- Kiểm tra [learningStatsStorage.ts](src/services/learningStatsStorage.ts), [gameHistoryStorage.ts](src/services/gameHistoryStorage.ts) và [backupStorage.ts](src/services/backupStorage.ts) cùng nhau. Khi thiếu trường chuỗi đúng, suy ra từ các lượt còn lưu nếu đủ dữ liệu. Nếu không đủ, giữ số liệu cũ, không tự gán chuỗi hoàn hảo. Loại các từ đã xóa khỏi danh sách luyện.
- Lưu kết quả thắng/thua và số mạng còn lại cho ván mới. Với ván cũ thiếu dữ liệu, để trống nhãn thắng/thua vì luật đã thay đổi.

**Nghiệm thu** bằng bản sao lưu trước nâng cấp, sửa CAT thành DOG, sửa riêng nghĩa, xóa từ, tải lại và khôi phục. Không chuyển lỗi CAT sang DOG, không nhân đôi lịch sử.

### 1.3 Đo hiệu năng và âm thanh

- Dùng kịch bản cố định trong [session.test.ts](src/game/session.test.ts) làm mốc điểm. Thêm lượt gõ nhanh, nghe chậm, phá thành liên tiếp, tạm dừng giữa cú phun lửa và ván 500 từ mô phỏng.
- Đo bản build ở 1080p trên Chrome và Edge, ghi rõ CPU, GPU, trình duyệt, độ phân giải và chế độ đồ họa. Ghi thời gian tới khung hình chơi được, FPS trung vị, thời gian khung hình ở phân vị 95, số lần vẽ và bộ nhớ sau 10 lần chơi lại. Đo riêng trang chủ, lúc rồng bay và lúc thành vỡ.
- So sánh âm thanh tại các đoạn đọc thường, đọc chậm, gõ liên tục khi nghe và từ mới ngay sau một lần phá thành. Dùng [đoạn phối mẫu](audio-preview/word-castle.wav) để đối chiếu. Nghe thêm bản thực tế qua loa laptop và tai nghe.

**Đầu ra** là bảng đo có cấu hình máy kèm lỗi tái hiện được. Ghi “chưa đo” cho cấu hình chưa có. Các mục tiêu bên dưới là tiêu chí dự kiến.

## Đợt 2 · Ván ngắn và ôn lại ngay

1. **Chọn độ dài ván.** Thêm 5 từ, 10 từ, toàn bộ danh sách ở màn chuẩn bị. Mặc định đề xuất 10, luôn ghi số sẽ chơi thực tế. Chọn chế độ luyện trước, rồi mới giới hạn độ dài. Nếu chỉ có 2 từ phù hợp, chơi đúng 2 từ.
2. **Chơi tiếp bộ dài.** Lưu thứ tự ID đã trộn và vị trí tiếp theo theo bộ trong localStorage. Phân biệt “Chơi tiếp” với “Chơi lại ván này”. Chỉ đánh dấu từ đã gặp sau khi có kết quả. Nếu thua sớm, giữ các từ chưa gặp. Khi sửa bộ, loại ID đã xóa, nối từ mới vào cuối đợt. Ôn từ sai không làm dịch tiến độ chính.
3. **Trang chủ và trang chọn bộ.** Khi đã có tiến độ, nút “Chơi tiếp” hiển thị tên bộ và số từ còn lại. Giữ lối vào toàn bộ thư viện. Cho lọc bộ đang học và bộ có từ cần ôn.
4. **Phản hồi trong ván.** Sau hai lần sai ở cùng vị trí, gợi ý Shift + Space. Đánh dấu chữ đang chờ xử lý khác với chữ đã được xác nhận khi đạn chạm rồng. Không hé lộ đáp án.
5. **Sau ván.** Ưu tiên từ sai, cho xem nghĩa và nghe lại từng từ. Từ trang thống kê mở bài ôn theo đúng bộ. Nếu không còn từ cần ôn, đề xuất tiếp tục bộ đang học.

**Nghiệm thu** với bộ 7, 23 và 500 từ. Bộ 23 từ chia thành 10 + 10 + 3 khi đi hết từng ván. Tải lại trang sau ván đầu vẫn còn 13 từ. Không lặp từ trước khi hết một vòng, trừ thao tác ôn hoặc chơi lại có chủ đích. Thua ở từ thứ 3 của bộ 23 từ thì còn 20 từ chưa gặp.

## Đợt 3 · Nhịp chơi, âm thanh và hiệu năng 3D

### Thời gian và bàn phím

[GameEngine.ts](src/game/GameEngine.ts) hiện giới hạn bước mô phỏng ở 50 ms. [sessionLoop.ts](src/game/sessionLoop.ts) có thể giảm nhịp vẽ trên GPU chậm. Đo cùng một lượt ở 15, 30, 60 và 120 FPS. Nếu thời gian tới tường lệch, chia thời gian đã trôi thành nhiều bước nhỏ, giới hạn phần bù và tạm dừng khi tab mất tiêu điểm. Chỉ một nơi được cập nhật engine. Giữ thứ tự xử lý đạn cuối trước va chạm tường.

**Mục tiêu** là thời gian tới thành lệch tối đa 0,1 giây trong kịch bản 15–120 FPS đều, cùng kết quả, không nuốt hoặc nhân đôi phím, không trừ mạng trong lúc tạm dừng.

### Ưu tiên phát âm

- Tách thanh âm lượng giọng đọc và hiệu ứng trong cài đặt. Khởi tạo từ mức âm lượng hiện có. Giữ cơ chế hạ hiệu ứng xuống 14% khi đọc làm mốc nghe thử.
- [speechService.ts](src/services/speechService.ts) báo rõ khi cả bản thu và giọng máy đều lỗi. Tạm dừng lượt nghe, cho thử lại hoặc chuyển sang luyện bằng nghĩa với lựa chọn rõ ràng. Tránh trừ mạng vì chưa phát được từ.
- [soundEffects.ts](src/services/soundEffects.ts) dừng âm còn chờ khi thoát ván. Kiểm tra phát lại, phát chậm, đổi UK/US, mất mạng internet và đổi từ liên tục.

**Nghiệm thu** là chỉ có một giọng đọc hoạt động tại một thời điểm, âm lượng hiệu ứng trở lại đúng mức sau đọc xong, lỗi hoặc hủy. Người nghe nhận ra ít nhất 9/10 từ quen thuộc khi gõ nhanh trong bài nghe thử có hiệu ứng.

### Cảnh Three.js

- Thêm mức Tự động, Tiết kiệm, Cao. Dựa vào kết quả đo để ưu tiên giảm độ phân giải, hạt khói và chi tiết nền. Giữ nét ô chữ và thanh máu. Tách tùy chọn rung màn hình khỏi âm lượng.
- Kiểm tra [GameScene.tsx](src/game3d/GameScene.tsx), [Battle.tsx](src/game3d/Battle.tsx) và [CastlePreview.tsx](src/components/CastlePreview.tsx). Dừng cảnh xem trước khi khuất, kiểm tra giải phóng tài nguyên khi chuyển trang. Khi tải lại WebGL, khôi phục đúng máu rồng, đoạn tường vỡ và hàng đợi phím.
- Kiểm tra bố cục ở 1280×720, 1366×768, 1920×1080 và màn hình siêu rộng. Từ dài 14 chữ, khói lửa, bảng kết quả và nút nghe phải đọc được ở cả ngày và đêm.

**Mục tiêu** ở 1080p là 60 FPS trên GPU rời, ít nhất 30 FPS ở mức Tiết kiệm trên GPU tích hợp. Thời gian khung hình phân vị 95 lần lượt dưới 22 và 40 ms. Không tăng đều số geometry và texture sau 10 lần chơi lại.

## Đợt 4 · Thêm nội dung có thể chơi thử

- **Một màn mới trước.** Dựng đèo tuyết với ánh sáng lạnh, cờ và tuyết xa bảng chữ. Tái sử dụng mô hình và cấu hình chuyển động. Chỉ làm thêm núi lửa nếu màn đầu đạt mục tiêu hiệu năng.
- **Rồng cuối màn.** Thử trong chế độ thử thách tự chọn từ 10 từ trở lên. Dùng từ cuối trong danh sách, thay dáng sừng, màu cánh, tiếng gầm và hoạt cảnh xuất hiện. Giữ một chữ đúng tương ứng một vạch máu, cùng thời gian và cách trừ mạng.
- **Thành bị phá.** Thêm đá cháy sém, than hồng tắt dần và biến thể vỡ theo vị trí. Giảm hiệu ứng ở vùng sát chữ và khi người chơi chọn giảm chuyển động.
- **Phần thưởng.** Cho mở cờ thành hoặc màu áo choàng theo số buổi hoàn thành. Lưu riêng tùy chọn trang trí, không cộng điểm hoặc tăng mạng.

**Nghiệm thu** bằng cùng danh sách từ và chuỗi phím ở hai màn. Điểm, số mạng, số lần đọc từ và kết quả từng từ phải trùng nhau. Người chơi có thể quay lại màn gốc bất kỳ lúc nào trước ván.

## Thứ tự thay đổi mã và kiểm tra phát hành

| Lần thay đổi | Phạm vi | Bằng chứng cần có |
|---|---|---|
| 1 | Bộ lọc, trạng thái rỗng và kết quả | Test cho 0, 2 và hơn 20 từ yếu, thắng 1–3 mạng và thua 0 mạng |
| 2 | Phân loại, ID từ và sao lưu | Khôi phục dữ liệu cũ, sửa và xóa từ rồi tải lại |
| 3 | Kịch bản đo | Bảng đo gốc, mẫu nghe và danh sách cấu hình chưa thử |
| 4 | Ván ngắn và tiến độ | Test 23 từ, thua sớm, chơi lại và tiếp tục |
| 5 | Trang chủ, kết quả và thống kê | Chơi từ trang chủ đến ôn lại hoàn toàn bằng bàn phím |
| 6 | Đồng hồ mô phỏng, âm thanh và cài đặt | So sánh nhịp chơi, phát âm thất bại, nghe lại và hủy |
| 7 | Chất lượng 3D và khôi phục cảnh | Đo lại trên cùng cấu hình, thử mất WebGL giữa ván |
| 8 | Đèo tuyết và rồng cuối màn | Chơi thử hai màn với cùng dữ liệu và kiểm tra giảm chuyển động |

Mỗi lần thay đổi cần chạy `npm test` và `npm run build`. Nếu chỉ vượt qua khi tăng thời gian chờ, ghi lại bài chậm và tìm nguyên nhân. Trước phát hành, kiểm tra cả bản dựng dùng máy chủ có endpoint từ điển, vì bản xem trước tĩnh chưa bao gồm đầy đủ dịch vụ tra từ.

**Việc nên bắt đầu ngay khi triển khai** là viết kiểm thử cho bộ 50 từ chỉ có 2 từ yếu, sửa bộ lọc và xử lý danh sách rỗng. Việc này có thể kiểm chứng độc lập và là nền tảng để chia ván chính xác.
