# Kế hoạch cải tiến Word Castle

Xem [kế hoạch chuyển sang Three.js](./THREEJS_PLAN.md) để triển khai và kiểm thử phiên bản 3D cho trình duyệt máy tính.

Rà soát phiên bản `9a26c74`. Mục tiêu trước mắt là để người chơi biết mình sai ở đâu, luyện lại đúng từ và thấy được tiến bộ. Giữ cách chơi nghe rồi gõ chữ, tập trung vào bàn phím máy tính.

## Đợt 1 — Kết quả đáng tin cậy

1. **Sửa đáp án bị gắn nhầm.** Trong [GameEngine](src/game/GameEngine.ts#L120), khi hàng đợi hết, `activeWord` vẫn là từ cuối. [GamePage](src/components/GamePage.tsx#L233) dùng nó làm từ vừa bỏ lỡ nếu cả ván có bất kỳ lần bỏ lỡ nào. Dùng bản ghi `missed` cuối trong `wordResults` và đổi nhãn thành “Từ bỏ lỡ gần nhất”. Viết test với thứ tự cố định, bỏ lỡ CAT rồi hoàn thành DOG. Kết quả phải ghi CAT, nút ôn chỉ đưa CAT vào ván mới. Kiểm tra thêm trường hợp hết mạng và ván hoàn hảo.
2. **Làm rõ luật và điểm.** Giữ luật hiện tại trong đợt này. Phân biệt thông báo “Hết mạng” và “Đã đi hết bộ, còn từ bỏ lỡ”. Ghi rõ “Độ chính xác khi gõ” và hiển thị riêng số từ hoàn thành trên tổng số từ đã gặp. Ví dụ bỏ lỡ một từ mà chưa gõ, gõ đúng trọn từ còn lại sẽ cho 100% phím đúng và 1/2 từ hoàn thành. Cập nhật trang chủ và PROJECT_DESCRIPTION.txt theo [công thức điểm](src/game/scoring.ts), 100 điểm cơ bản cộng tối đa 50 điểm combo.
3. **Ổn định kiểm thử.** Đo thời gian từng bước trong App.test.tsx và VocabularyPage.test.tsx, nhất là luồng tra từ và thêm từ thứ 500. Chạy riêng rồi chạy toàn bộ để phân biệt vấn đề chờ giao diện với tải khi chạy song song. Mục tiêu là ba lần chạy liên tiếp qua với cấu hình mặc định.

## Đợt 2 — Ôn đúng từ, ghi nhận tiến bộ

1. **Thống nhất cách phân loại.** [practice.ts](src/game/practice.ts#L9) cộng dồn lỗi cũ, còn [StatisticsPage](src/components/StatisticsPage.tsx#L15) tính thành thạo độc lập. Một từ có 30 chữ đúng, 1 chữ sai, 3 lần hoàn thành và 0 lần bỏ lỡ đang thuộc cả hai nhóm. Dùng một hàm phân loại cho thống kê và chọn bài. Thử quy tắc hết yếu sau 3 lượt hoàn hảo liên tiếp, đưa lại vào nhóm cần ôn khi sai. Giữ số lỗi tích lũy để xem lịch sử. Nếu lưu chuỗi đúng mới, bổ sung đọc dữ liệu cũ và kiểm thử khôi phục bản sao lưu.
2. **Chọn bài theo đúng nhãn.** Hiện chế độ Từ yếu lấy tới 20 từ kể cả từ có điểm yếu bằng 0. Ôn lại cũng rơi vào nhánh này nếu 10 ván gần nhất không có lỗi. Lọc trước khi giới hạn, hiển thị số từ đủ điều kiện và cho chọn Tất cả từ khi danh sách trống. Thêm nút luyện trực tiếp từ Thống kê theo từng bộ. Thử bộ mới, bộ chỉ có 2 từ yếu trong 50 từ và bộ có hơn 20 từ yếu.
3. **Giữ đúng danh tính từ.** [VocabularyPage](src/components/VocabularyPage.tsx#L78) giữ ID khi sửa từ tiếng Anh. Thống kê dùng ID bộ và ID từ nên đổi CAT thành DOG có thể chuyển cả lỗi cũ sang DOG. Cấp ID mới khi đổi chính tả sau chuẩn hóa, giữ ID khi chỉ sửa nghĩa. Lọc từ đã xóa khỏi danh sách có thể luyện, giữ nguyên lịch sử ván cũ. Kiểm tra cả sau khi tải lại trang.

## Đợt 3 — Thử nghiệm nhịp chơi và trải nghiệm desktop

- **Ván ngắn.** Cho chọn 5, 10 từ hoặc cả bộ. Hiện số từ thực tế trước khi bắt đầu. Với bộ 500 từ, thử chia thành các lượt 10 từ, không lặp trước khi đi hết bộ. Ghi nhận số ván hoàn thành và số lượt chọn ôn tiếp trong buổi chơi thử.
- **Gợi ý có chủ đích.** Khi gõ sai cùng vị trí hai lần, đề nghị nghe chậm. Sau ván, cho nghe lại từng từ sai và xem nghĩa ngay trên dòng kết quả. Kiểm tra phát âm không chồng nhau khi chuyển từ, tạm dừng hoặc về trang chủ. Nếu cả bản ghi và giọng máy đều lỗi, cho thử lại hoặc hiện nghĩa làm gợi ý trước khi tính thời gian.
- **Kiểm tra trên máy tính.** Kiểm tra cửa sổ, toàn màn hình, đổi tab, phím tắt và giảm chuyển động trên laptop và desktop.

## Đồ họa 3D trên máy tính

Xem [kế hoạch Royal Castle](./THREEJS_PLAN.md) để theo dõi phần đồ họa, hiệu năng và các tiêu chí nghiệm thu.

## Cách triển khai

Mỗi mục là một thay đổi riêng có kiểm thử. Bắt đầu bằng test CAT → DOG, sau đó sửa màn kết quả. Tách bảng kết quả khỏi GamePage khi chỉnh phần này để có thể kiểm thử trực tiếp với dữ liệu ván mẫu. Chạy `npm test` và `npm run build` sau mỗi đợt.

Lần rà soát này build thành công. Lần chạy mặc định qua 68/70 bài, hai bài ở đợt 1 vượt 5 giây. Chạy lại với `npm test -- --testTimeout=30000` qua 70/70. Chưa xác định nguyên nhân timeout và chưa chơi thử trên thiết bị thật. Các ngưỡng ôn tập và độ dài ván ở trên là đề xuất để thử nghiệm.
