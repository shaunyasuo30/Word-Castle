# Word Castle 3D — Kế hoạch triển khai trên web

**Phạm vi** · Web 3D cho máy tính dùng bàn phím và chuột. Royal Castle tự tải khi chọn bộ từ. Yêu cầu WebGL 2. Khi gặp lỗi, tạm dừng và tải lại cảnh 3D. Dừng phát triển giao diện cảm ứng.

### Tiến độ bản thử nghiệm

- Đã ghi mốc bằng `session.test.ts` cho ván 8, 9 và 14 chữ. Kết quả là 285 điểm, 2 mạng, 1 phím sai và 1 từ bỏ lỡ. Chưa đo FPS gốc trên thiết bị thật.
- Tách vòng lặp, dùng một khung cảnh Three.js phủ toàn bộ chiều ngang với bảng chữ 3D căn giữa. Cảnh sử dụng hình khối dựng bằng mã, ánh sáng ngày/đêm, tháp, đuốc, rồng và bầu trời sao.
- Đã thử WebGL trên Edge và trình duyệt tích hợp. Có kiểm thử tự động cho thiết bị thiếu WebGL 2 và lỗi giữa lượt. Cần kiểm tra mất context thật và ván dài trên nhiều cấu hình GPU.
- Ưu tiên nhịp làm tươi của màn hình. Giảm tần suất vẽ cảnh khi máy quá tải và giữ nền tĩnh khi khung chậm liên tục. Chữ và tính điểm tiếp tục chạy.

**Mục tiêu** · Chơi trọn ván trên laptop và PC, giữ thao tác gõ, nghe lại và tạm dừng bằng bàn phím. Ưu tiên 60 FPS ở 1080p, đo riêng trên GPU tích hợp và GPU rời.

**Ưu tiên** · Đọc đúng chữ → giữ nhịp nghe và gõ → chạy ổn định → tăng chi tiết cảnh. Chỉ đầu tư model hoàn chỉnh khi bản dựng hình khối đơn giản đã qua kiểm tra về bố cục và tốc độ.

## 1. Trải nghiệm và mỹ thuật

### Bố cục một ván

| Vùng | Nội dung | Quy tắc |
|---|---|---|
| Thanh trên | Điểm, tiến độ, tim, tạm dừng, cài đặt, toàn màn hình | Gom giọng đọc, tốc độ, âm lượng và ngày/đêm vào bảng mở rộng. Giữ thao tác nghe lại ngoài bảng |
| Xa | Đồi, rừng, tháp xa, mây và sương | Giảm tương phản dần theo khoảng cách. Giữ vùng giữa trời ít chi tiết |
| Giữa | Bảng chữ nổi, phản hồi đúng sai, nghĩa tiếng Việt | Mặt chữ luôn song song màn hình. Cỡ chữ ổn định trong suốt lượt |
| Đường bay | Một rồng cho mỗi từ, nằm dưới bảng chữ | Số vạch máu còn lại bằng số chữ còn thiếu. Hạ rồng khi chữ cuối trúng đích. |
| Dưới | Tường đá, nút nghe và thanh phím tắt | Space nghe lại, Shift + Space nghe chậm, F2 tạm dừng và tiếp tục |

**Phong cách** · Khối 3D cách điệu, cạnh vát nhẹ, hình dáng dễ nhận diện. Giữ xanh tím, vàng ấm, xanh ngọc và bảng chữ hồng kem từ trang chủ. Ban ngày dùng trời xanh, tán cây sáng và bóng mềm. Ban đêm dùng xanh chàm, viền trăng lạnh, cửa sổ vàng. Đổi ánh sáng theo lựa chọn hiện có, giữ nguyên thời điểm trong ván.

**Phản hồi** · Ô hiện tại có viền đậm và dấu chỉ dưới chân. Đúng thì chữ nảy nhẹ và hiện dấu ✓, sai thì hiện × tại ô cần sửa. Khi hoàn thành, giữ nguyên thời gian đọc nghĩa của engine rồi mới cho bảng tan thành hạt sáng. Khi mất mạng, thêm vết nứt trên tường. Rồng bị hạ khi hoàn tất từ. Rồng tới thành phun lửa rồi rút lui. Với tùy chọn giảm chuyển động, bỏ rung, nảy và chuyển động nền, giữ dấu chỉ, chữ và thông tin điểm.

**Chưa đưa vào bản đầu** · Di chuyển camera tự do, bản đồ thứ hai, cửa hàng, boss, vật lý mới, thay đổi luật thắng hoặc thuật toán chọn từ. Theo dõi các cải tiến học tập riêng trong [kế hoạch chung](./IMPROVEMENT_PLAN.md).

## 2. Kiến trúc đề xuất

Giữ React 19, TypeScript, Vite và Vitest. Dùng Three.js và React Three Fiber 9 theo [hướng dẫn tương thích React](https://r3f.docs.pmnd.rs/getting-started/installation). Thêm kiểu TypeScript phù hợp với bản Three.js đã chọn, kiểm tra phụ thuộc ngang hàng và lưu lockfile. Chỉ thêm Drei nếu thực sự cần cho model hoặc animation. Hoãn thư viện hiệu ứng hậu kỳ và quản lý trạng thái riêng đến khi có nhu cầu đo được.

| Thành phần | Trách nhiệm |
|---|---|
| [GameEngine.ts](./src/game/GameEngine.ts) | Là nguồn duy nhất quyết định từ, thời gian, kết quả, hàng đợi phím và điểm |
| [GamePage.tsx](./src/components/GamePage.tsx) | Sở hữu phiên chơi, âm thanh, sự kiện bàn phím, HUD, lưu kết quả và trạng thái hiển thị |
| `src/game/wordLayout.ts` | Tách công thức chiều rộng, tâm ô và vị trí chữ đang dùng trong engine và [board.ts](./src/game3d/board.ts) |
| `src/game/sessionLoop.ts` | Đồng bộ engine, lớp chữ và cảnh 3D, giảm tốc độ vẽ nền nếu cần |
| `src/components/SceneViewport.tsx` | Tải cảnh theo phiên, xử lý lỗi, thông báo thiếu WebGL |
| `src/game3d/GameScene.tsx` | Camera, ánh sáng, địa hình, tường và rồng. Không phát âm hay lưu điểm |
| `src/game3d/RoyalCastle.tsx` | Tạo và gộp hình học tĩnh của bản đồ |
| `src/game3d/Battle.tsx` | Hiển thị ô chữ, đạn và hiệu ứng bằng các nhóm mesh 3D |
| `public/models/royal-castle/` | Model GLB, texture và danh sách nguồn, tác giả, giấy phép, dung lượng |

### Một phiên chơi, một đồng hồ

1. Giữ vòng `requestAnimationFrame` của phiên làm nơi duy nhất gọi `engine.update(dt)`. Giữ giới hạn bước 0,05 giây hiện có.
2. Sau cập nhật, chuyển dữ liệu chỉ đọc cho bộ vẽ đang hoạt động. Dùng [Canvas với frameloop="never"](https://r3f.docs.pmnd.rs/api/canvas) và [advance](https://r3f.docs.pmnd.rs/api/hooks) cho cảnh 3D. Xác minh đơn vị thời gian bằng thử nghiệm animation 1 giây. Không gọi engine lần hai trong `useFrame`.
3. Dùng `onChange` cho HUD. [GameSnapshot](./src/game/types.ts) thiếu vị trí bảng và chỉ số ô, đồng thời sao chép danh sách kết quả. Tránh tạo snapshot mới cho từng khung hình. Dùng ref đọc vị trí sau bước cập nhật.
4. Khi pause, chỉ vẽ lại nếu kích thước, chủ đề hoặc chất lượng thay đổi. Khi ẩn tab, dừng âm thanh và tự pause ván đang chạy. Khi trở lại, đợi người chơi tiếp tục, đặt lại mốc thời gian và dùng lại logic đọc từ hiện tại.
5. Giữ `onWord`, `onSound` và `onFinish` ở cấp phiên. Khi đổi bộ vẽ, chỉ thay con của GameViewport. Không đổi key của GameSession, xáo lại từ, kích hoạt lại đếm ngược hay ghi thêm lịch sử.

### Tọa độ và chữ

- [FIELD](./src/game/config.ts) có kích thước 1000 × 620, tường tại y = 525. Giữ logic di chuyển trên mặt phẳng này. Dùng camera phối cảnh cố định nhìn hơi chếch xuống cho cảnh 3D.
- Với vùng khả dụng W × H sau khi trừ HUD và thanh phím tắt, chọn s = min(W/1000, H/620). Căn giữa khung, chuyển điểm bằng x' = offsetX + s·x, y' = offsetY + s·y. Nếu cần đặt vật thể tại cùng điểm, chiếu ngược qua camera tới mặt phẳng hiển thị rồi kiểm tra sai số khi chiếu trở lại.
- Bảng chữ 3D luôn nằm giữa khung cùng lớp HTML hiện nghĩa. Mở rộng cảnh 3D ở hai rìa khi chơi trên màn hình rộng.
- Kiểm tra ở 1280 × 720, 1366 × 768, 1920 × 1080, 2560 × 1440 và màn hình 21:9. Đo cả khi dùng mức thu phóng trình duyệt 125%.

## 3. Các đợt triển khai và tiêu chí qua đợt

Ước lượng cho một lập trình viên quen React và Three.js, sử dụng model có sẵn phù hợp giấy phép hoặc khối đơn giản. Mỗi đợt tương ứng một PR có thể kiểm tra độc lập. Chốt lại thời gian sau đợt 2.

| Đợt | Công việc và đầu ra | Điều kiện hoàn tất | Ngày công |
|---|---|---|---:|
| 0 · Đo bản gốc | Build, chạy test, ghi ảnh ngày/đêm, thời gian tải và FPS. Tạo dữ liệu thử cố định | Có cùng một kịch bản chạy lại được và ghi rõ hai bài từng timeout | 1–2 |
| 1 · Tách bộ vẽ | Tách vòng lặp, công thức bố cục và giao diện đọc dữ liệu. Đưa toàn bộ đồ họa trận đấu vào Three.js | Test cũ qua, ván mẫu giữ nguyên điểm, thứ tự sự kiện và kết quả. Không nhân đôi listener khi chơi lại | 2–3 |
| 2 · Ván 3D | Tự tải 3D khi vào màn chơi, kiểm tra camera và bảng chữ | Chơi đến kết quả và ôn sai, đọc được từ 14 chữ | 3–5 |
| 3 · Bố cục desktop | Kiểm tra phím tắt, toàn màn hình, alt-tab, mất WebGL | Tiếp tục đúng từ, số mạng, điểm và phím đang chờ | 2–4 |
| 4 · Royal Castle | Hoàn chỉnh cảnh nhiều lớp, hai bộ ánh sáng, rồng có animation bay và ăn mừng, hiệu ứng ô chữ và tường | Kiểm tra cảnh sáng/tối với từ ngắn và dài. Rồng, hạt sáng và tháp không che chữ. Có hồ sơ nguồn tài nguyên | 4–7 |
| 5 · Tối ưu và phát hành thử | Đo trên máy thật, giảm chi phí vẽ, thử chơi liên tục, hoàn thiện hướng dẫn và công tắc tắt 3D | Đạt ngân sách bên dưới trên thiết bị đã ghi nhận hoặc giữ 3D ở chế độ thử nghiệm | 3–5 |

**Tổng dự kiến 15–26 ngày công**, trong đó 6–10 ngày cho ván 3D tối giản đầu tiên. Chưa tính thiết kế, dựng hình, tạo xương và làm chuyển động cho rồng độc quyền từ đầu.

## 4. Tải tài nguyên, xử lý lỗi và hiệu năng

- Tách Three.js bằng React.lazy để trang chủ và kho từ không cần tải gói 3D.
- Trước khi vẽ xong khung đầu, hiển thị trạng thái tải và khóa nút bắt đầu. Cho phép tải lại cảnh nếu quá 15 giây.
- [WebGLRenderer cần WebGL 2](https://threejs.org/docs/pages/WebGLRenderer.html). Nếu mất WebGL, tạm dừng ván, dừng âm thanh và cho phép tải lại cảnh.
- Dùng chung vật liệu, gộp vật thể tĩnh, dùng InstancedMesh cho cây và đá lặp lại. Tái sử dụng hạt, giải phóng tài nguyên riêng của cảnh khi rời trang. Không giải phóng tài nguyên dùng chung khi còn cảnh tham chiếu.

| Mức | Giới hạn tỉ lệ điểm ảnh đề xuất | Hiệu ứng |
|---|---:|---|
| Thấp | 1 | Bóng giả, ít cây và hạt, tắt hậu kỳ |
| Vừa | 1,5 | Một nguồn sáng đổ bóng, bản đồ bóng 1024, mật độ cảnh vừa |
| Cao | 2 | Bóng 2048, tăng chi tiết, thử bloom nhẹ nếu còn ngân sách |

**Mục tiêu cần đo** · Tải ban đầu dưới 5 MB. Đo bản production, tải lạnh ba lần. Ghi CPU, GPU, trình duyệt và độ phân giải. Sau 10 giây làm nóng, lấy mẫu 60 giây có rồng và hiệu ứng. Mục tiêu 60 FPS ở 1080p, thời gian khung hình phân vị 95 dưới 20 ms.

## 5. Kiểm thử và quyết định phát hành

| Tình huống | Cách kiểm tra | Kết quả bắt buộc |
|---|---|---|
| Luật chơi | Cố định thứ tự từ và vị trí trong test, phát cùng chuỗi phím và dt. Thử gõ nhanh, sai, bỏ lỡ, hết mạng, hoàn hảo | Cùng điểm, combo, mạng, kết quả từng từ và số lần phát sự kiện |
| Bố cục | Thử từ dài 1, 8, 9, 14 chữ và nghĩa 100 ký tự tại hai biên x = 400 và 600 | Tâm ô đúng, không cắt chữ, không chồng nút nghe |
| Màn hình | Laptop 720p, desktop 1080p và 1440p, màn hình rộng, toàn màn hình | Thấy bảng chữ và phím tắt không cần cuộn |
| Âm thanh | UK/US, nghe chậm, mất mạng, pause, đổi tab, chơi lại | Không đọc trùng do đổi cảnh. Tiếp tục đúng từ |
| Lỗi đồ họa | Thiếu WebGL 2, GLB lỗi, tải chậm, mất context lúc đếm ngược, đang chơi và sau kết quả | Cho phép tải lại cảnh 3D. Không mất ván hoặc lưu hai lần |
| Độ bền | Chơi lại và thoát 10 lần, theo dõi bộ nhớ, số context và listener | Không tăng đều sau các chu kỳ đã làm nóng. Mỗi lần nhấn phím chỉ nhận một lần |

Chạy `npm test` và `npm run build`. Kiểm tra thêm trên Chrome, Edge, Firefox và Safari cho máy tính. Ghi rõ các cấu hình chưa được đo.

**Phát hành** · Dùng 3D mặc định. Trước khi phát hành rộng, xác minh khả năng đọc, độ ổn định sau 10 ván và khôi phục khi mất WebGL.

**Việc tiếp theo** · Đo hiệu năng 1080p, kiểm thử ván dài, tăng chiều sâu bằng vật liệu và bóng đổ, hoàn thiện chuyển động của rồng theo kết quả từng từ.
