/* Cinemeo — catalog + tag taxonomy (demo data) */
(function () {
  'use strict';

  const PLATFORMS = {
    pc:      { label: 'PC',          kind: 'game' },
    ps5:     { label: 'PlayStation', kind: 'game' },
    xbox:    { label: 'Xbox',        kind: 'game' },
    switch:  { label: 'Switch',      kind: 'game' },
    mobile:  { label: 'Mobile',      kind: 'game' },
    netflix: { label: 'Netflix',     kind: 'stream' },
    appletv: { label: 'Apple TV+',   kind: 'stream' },
    max:     { label: 'Max',         kind: 'stream' },
    disney:  { label: 'Disney+',     kind: 'stream' },
    vod:     { label: 'Thuê số',     kind: 'stream' }
  };

  const TAGS = {
    'soulslike': 'Souls-like', 'open-world': 'Thế giới mở', 'dark-fantasy': 'Dark fantasy',
    'story-rich': 'Cốt truyện sâu', 'turn-based': 'Theo lượt', 'crpg': 'RPG cổ điển',
    'roguelike': 'Roguelike', 'deckbuilder': 'Xếp bài', 'metroidvania': 'Metroidvania',
    'exploration': 'Khám phá', 'puzzle': 'Câu đố', 'horror': 'Kinh dị', 'co-op': 'Co-op',
    'chill': 'Thư giãn', 'sim': 'Mô phỏng', 'action': 'Hành động', 'stealth': 'Lén lút',
    'sci-fi': 'Sci-fi', 'fantasy': 'Kỳ ảo', 'crime': 'Tội phạm', 'romance': 'Lãng mạn',
    'animation': 'Hoạt hình', 'drama': 'Chính kịch', 'mystery': 'Bí ẩn',
    'cinematic': 'Điện ảnh', 'philosophy': 'Triết lý', 'worldbuilding': 'Thế giới quan',
    'short': 'Ngắn, một buổi', 'multiplayer': 'Nhiều người', 'family': 'Gia đình',
    'sandbox': 'Sandbox', 'farming': 'Nông trại', 'detective': 'Trinh thám',
    'experimental': 'Thử nghiệm', 'comedic': 'Hài', 'platformer': 'Platformer',
    'strategy': 'Chiến thuật', 'narrative': 'Kể chuyện', 'intense': 'Dồn dập',
    'mellow': 'Buồn man mác'
  };

  const GENRES = {
    action: 'Hành động',
    adventure: 'Phiêu lưu',
    rpg: 'Nhập vai & chiến thuật',
    sim: 'Mô phỏng & quản lý',
    horror: 'Kinh dị',
    puzzle: 'Giải đố & trinh thám',
    story: 'Kể chuyện'
  };

  const GENRE_BY_TAG = {
    'soulslike': 'action', 'action': 'action', 'roguelike': 'action', 'platformer': 'action',
    'co-op': 'action', 'stealth': 'action',
    'open-world': 'adventure', 'exploration': 'adventure', 'metroidvania': 'adventure',
    'crpg': 'rpg', 'turn-based': 'rpg', 'deckbuilder': 'rpg', 'strategy': 'rpg', 'dark-fantasy': 'rpg',
    'sim': 'sim', 'farming': 'sim', 'sandbox': 'sim', 'chill': 'sim',
    'horror': 'horror',
    'puzzle': 'puzzle', 'detective': 'puzzle', 'mystery': 'puzzle',
    'story-rich': 'story', 'narrative': 'story', 'cinematic': 'story', 'philosophy': 'story',
    'crime': 'story', 'drama': 'story', 'romance': 'story', 'mellow': 'story'
  };

  const MOODS = {
    intense:  'Dồn dập',
    calm:     'Thư thái',
    cerebral: 'Suy nghĩ nhiều',
    social:   'Chơi cùng người khác',
    mellow:   'Buồn man mác'
  };

  const STATUSES = {
    playing:  { label: 'Đang chơi',  short: 'Đang chơi' },
    finished: { label: 'Đã xong',    short: 'Đã xong' },
    wishlist: { label: 'Muốn chơi',  short: 'Muốn chơi' },
    paused:   { label: 'Tạm dừng',   short: 'Tạm dừng' }
  };

  const CATALOG = [
    {
      id: 'elden-ring', title: 'Elden Ring', type: 'game', creator: 'FromSoftware', year: 2022,
      platforms: ['pc', 'ps5', 'xbox'], tags: ['soulslike', 'open-world', 'dark-fantasy', 'intense'],
      mood: ['intense', 'cerebral'], minutes: 3600, score: 96,
      blurb: 'Vùng Đất Xen Giữa mở ra không giới hạn: mỗi ngọn đồi che một bí mật, mỗi con boss là một bài kiểm tra tính kiên nhẫn. Thiết kế thế giới ở đây dạy người chơi cách quan sát thay vì dẫn đường.',
      palette: ['#2b2416', '#7d5c22', '#e3c274'], motif: 4
    },
    {
      id: 'bg3', title: "Baldur's Gate 3", type: 'game', creator: 'Larian Studios', year: 2023,
      platforms: ['pc', 'ps5', 'xbox'], tags: ['crpg', 'turn-based', 'story-rich', 'fantasy', 'multiplayer'],
      mood: ['cerebral', 'social'], minutes: 6000, score: 96,
      blurb: 'Một vở kịch tập thể với hàng nghìn nhánh lựa chọn. Bạn không chỉ thắng trận đánh, bạn còn phải sống với những gì mình đã nói.',
      palette: ['#241a2c', '#6b3f66', '#e0a3c8'], motif: 0
    },
    {
      id: 'clair-obscur', title: 'Clair Obscur: Expedition 33', type: 'game', creator: 'Sandfall Interactive', year: 2025,
      platforms: ['pc', 'ps5', 'xbox'], tags: ['turn-based', 'story-rich', 'fantasy', 'cinematic'],
      mood: ['mellow', 'cerebral'], minutes: 2700, score: 93,
      blurb: 'Một cuộc thám hiểm tuyệt vọng chống lại thực thể vẽ nên cái chết bằng những con số. Hệ thống chiến đấu theo lượt kết hợp nhịp phản xạ, và mỹ thuật lấy cảm hứng từ hội họa Pháp.',
      palette: ['#1d2430', '#3f6b7d', '#d9b26a'], motif: 5
    },
    {
      id: 'hades-2', title: 'Hades II', type: 'game', creator: 'Supergiant Games', year: 2024,
      platforms: ['pc', 'switch'], tags: ['roguelike', 'action', 'fantasy', 'story-rich'],
      mood: ['intense'], minutes: 2400, score: 92,
      blurb: 'Melinoë đối đầu Titan với phép thuật, lưỡi hái và những lần chết có ý nghĩa. Mỗi lượt chạy ngắn, mỗi cuộc trò chuyện lại mở thêm một lớp của gia đình Thần thoại Hy Lạp.',
      palette: ['#10241f', '#1f6b58', '#a8f0c6'], motif: 1
    },
    {
      id: 'zelda-totk', title: 'The Legend of Zelda: Tears of the Kingdom', type: 'game', creator: 'Nintendo EPD', year: 2023,
      platforms: ['switch'], tags: ['open-world', 'exploration', 'puzzle', 'fantasy'],
      mood: ['calm', 'cerebral'], minutes: 4800, score: 96,
      blurb: 'Vật lý là ngôn ngữ thiết kế. Ghép, dựng, bay — trò chơi không hỏi bạn có thể làm gì, nó chỉ đặt ra vấn đề và để bạn tự trả lời.',
      palette: ['#1b2a1c', '#4b7a3a', '#d8e8a0'], motif: 3
    },
    {
      id: 'alan-wake-2', title: 'Alan Wake 2', type: 'game', creator: 'Remedy', year: 2023,
      platforms: ['pc', 'ps5', 'xbox'], tags: ['horror', 'story-rich', 'mystery', 'cinematic'],
      mood: ['intense'], minutes: 1200, score: 89,
      blurb: 'Hai nhân vật, hai cách kể, một câu chuyện đang tự viết lại chính nó. Remedy đưa điện ảnh vào game mà không biến nó thành phim.',
      palette: ['#1a1414', '#5c1f1f', '#d97757'], motif: 2
    },
    {
      id: 'disco-elysium', title: 'Disco Elysium', type: 'game', creator: 'ZA/UM', year: 2019,
      platforms: ['pc', 'ps5', 'switch'], tags: ['crpg', 'detective', 'story-rich', 'philosophy'],
      mood: ['cerebral', 'mellow'], minutes: 1800, score: 91,
      blurb: 'Một thám tử mất trí nhớ, một thành phố đang mục rữa, và hai mươi giọng nói trong đầu bạn. Không có trận đánh nào — chỉ có những cuộc đối thoại không thể rút lại.',
      palette: ['#2a1f14', '#7a5a2a', '#e2c68b'], motif: 1
    },
    {
      id: 'balatro', title: 'Balatro', type: 'game', creator: 'LocalThunk', year: 2024,
      platforms: ['pc', 'switch', 'ps5', 'mobile'], tags: ['roguelike', 'deckbuilder', 'strategy'],
      mood: ['cerebral'], minutes: 1200, score: 90,
      blurb: 'Bài poker gặp toán học điên rồ. Một vòng chơi mười phút, và một bộ não không chịu dừng nghĩ về các tổ hợp joker.',
      palette: ['#141a2a', '#2f4a8a', '#f0c95a'], motif: 2
    },
    {
      id: 'hollow-knight', title: 'Hollow Knight', type: 'game', creator: 'Team Cherry', year: 2017,
      platforms: ['pc', 'switch', 'ps5', 'xbox'], tags: ['metroidvania', 'exploration', 'dark-fantasy', 'intense'],
      mood: ['melancholy', 'intense'], minutes: 2400, score: 90,
      blurb: 'Một vương quốc côn trùng đã chết, kể bằng những khoảng lặng và bản nhạc dây. Bản đồ không tự mở ra — bạn phải xứng đáng với nó.',
      palette: ['#121a22', '#2b5468', '#a9d6e0'], motif: 4
    },
    {
      id: 'outer-wilds', title: 'Outer Wilds', type: 'game', creator: 'Mobius Digital', year: 2019,
      platforms: ['pc', 'ps5', 'xbox', 'switch'], tags: ['exploration', 'mystery', 'sci-fi', 'philosophy'],
      mood: ['cerebral', 'mellow'], minutes: 1500, score: 85,
      blurb: 'Hệ mặt trời nhỏ, 22 phút trước khi mọi thứ lặp lại. Tiến trình duy nhất bạn nhận được là hiểu biết của chính mình.',
      palette: ['#141428', '#3a3a7a', '#c9b6f2'], motif: 0
    },
    {
      id: 'god-of-war-ragnarok', title: 'God of War Ragnarök', type: 'game', creator: 'Santa Monica Studio', year: 2022,
      platforms: ['ps5', 'pc', 'xbox'], tags: ['action', 'story-rich', 'fantasy', 'cinematic'],
      mood: ['intense', 'mellow'], minutes: 2400, score: 94,
      blurb: 'Một câu chuyện cha con trong bối cảnh tận thế Bắc Âu. Chuyển cảnh liền mạch, và một cú đấm biết kể chuyện.',
      palette: ['#1c1a1a', '#5e4a3a', '#e6c9a8'], motif: 5
    },
    {
      id: 'it-takes-two', title: 'It Takes Two', type: 'game', creator: 'Hazelight', year: 2021,
      platforms: ['pc', 'ps5', 'xbox', 'switch'], tags: ['co-op', 'family', 'platformer', 'comedic'],
      mood: ['social'], minutes: 900, score: 88,
      blurb: 'Một trò chơi chỉ tồn tại khi có hai người. Mỗi chương lại đổi nguyên tắc chơi, không chương nào lặp lại chương trước.',
      palette: ['#231a2a', '#7d4f8a', '#f2c1a0'], motif: 3
    },
    {
      id: 'stardew-valley', title: 'Stardew Valley', type: 'game', creator: 'ConcernedApe', year: 2016,
      platforms: ['pc', 'switch', 'ps5', 'xbox', 'mobile'], tags: ['farming', 'sim', 'chill', 'sandbox'],
      mood: ['calm'], minutes: 3600, score: 89,
      blurb: 'Một nông trại, bốn mùa, và hàng trăm việc nhỏ để làm mỗi ngày. Nhịp độ chậm chính là phần thưởng.',
      palette: ['#1e2416', '#5c7a34', '#f0d68a'], motif: 4
    },
    {
      id: 'pentiment', title: 'Pentiment', type: 'game', creator: 'Obsidian', year: 2022,
      platforms: ['pc', 'xbox', 'ps5', 'switch'], tags: ['detective', 'story-rich', 'philosophy', 'turn-based'],
      mood: ['cerebral', 'mellow'], minutes: 1200, score: 88,
      blurb: 'Một họa sĩ minh họa trong tu viện Bavaria thế kỷ 16, vẽ nên những vụ án không có lời giải hoàn hảo. Chữ nghĩa, niềm tin và hậu quả.',
      palette: ['#241c14', '#8a5a2a', '#ecd9a8'], motif: 1
    },
    {
      id: 'dave-the-diver', title: 'Dave the Diver', type: 'game', creator: 'Mintrocket', year: 2023,
      platforms: ['pc', 'switch', 'ps5'], tags: ['sim', 'roguelike', 'comedic', 'chill'],
      mood: ['calm', 'social'], minutes: 1800, score: 89,
      blurb: 'Lặn biển buổi sáng, bán sushi buổi tối. Một trò chơi liên tục tự thêm cơ chế mới mà không bao giờ mất nhịp.',
      palette: ['#0f2030', '#1d6b8a', '#9fe0e8'], motif: 0
    },
    {
      id: 'sea-of-stars', title: 'Sea of Stars', type: 'game', creator: 'Sabotage Studio', year: 2023,
      platforms: ['pc', 'switch', 'ps5', 'xbox'], tags: ['turn-based', 'fantasy', 'story-rich', 'puzzle'],
      mood: ['calm'], minutes: 1800, score: 88,
      blurb: 'Hai đứa trẻ của mặt trời và mặt trăng, một JRPG cổ điển được may lại bằng pixel thủ công. Mỗi khung hình đều đáng để dừng lại ngắm.',
      palette: ['#12202a', '#2e6b7a', '#f0d9a0'], motif: 3
    },
    {
      id: 'vampire-survivors', title: 'Vampire Survivors', type: 'game', creator: 'Poncle', year: 2022,
      platforms: ['pc', 'switch', 'mobile', 'xbox'], tags: ['roguelike', 'action', 'chill', 'short'],
      mood: ['calm', 'intense'], minutes: 900, score: 87,
      blurb: 'Bạn gần như không điều khiển gì, nhưng không thể rời mắt. Một bài học về phần thưởng tức thời và sự tích lũy.',
      palette: ['#1a1420', '#5a2a6b', '#e8b0f2'], motif: 2
    },
    {
      id: 'return-obra-dinn', title: 'Return of the Obra Dinn', type: 'game', creator: 'Lucas Pope', year: 2018,
      platforms: ['pc', 'switch', 'ps5'], tags: ['puzzle', 'detective', 'mystery', 'short'],
      mood: ['cerebral'], minutes: 600, score: 89,
      blurb: 'Sáu mươi thủy thủ, một con tàu ma, và một cuốn sổ. Trò chơi tin bạn đủ thông minh để không cần gợi ý.',
      palette: ['#e6e2d6', '#3a4250', '#1a1d24'], motif: 1
    },
    {
      id: 'death-stranding-2', title: 'Death Stranding 2', type: 'game', creator: 'Kojima Productions', year: 2025,
      platforms: ['ps5'], tags: ['exploration', 'sci-fi', 'story-rich', 'cinematic'],
      mood: ['mellow', 'cerebral'], minutes: 3000, score: 90,
      blurb: 'Vận chuyển trở thành một triết lý về kết nối. Địa hình, âm thanh và sự cô đơn được dàn dựng như một bộ phim dài.',
      palette: ['#1a2020', '#4a6b62', '#e0d0a0'], motif: 4
    },
    {
      id: 'blue-eye-samurai', title: 'Blue Eye Samurai', type: 'series', creator: 'Netflix · Amber Noizumi', year: 2023,
      platforms: ['netflix'], tags: ['animation', 'action', 'crime', 'drama'],
      mood: ['intense'], minutes: 400, score: 90,
      blurb: 'Một kiếm sĩ lai ở Nhật thời Edo, trả thù bằng sự lạnh lùng đáng sợ. Hoạt hình 3D được vẽ tay từng khung, hành động có trọng lượng thật.',
      palette: ['#12161a', '#2a4652', '#e0b25a'], motif: 2
    },
    {
      id: 'severance', title: 'Severance', type: 'series', creator: 'Apple TV+ · Dan Erickson', year: 2022,
      platforms: ['appletv'], tags: ['sci-fi', 'mystery', 'drama', 'philosophy'],
      mood: ['cerebral', 'intense'], minutes: 1100, score: 93,
      blurb: 'Một công ty tách ký ức nhân viên làm hai. Thiết kế sản xuất trắng lạnh và những hành lang vô tận làm nên nỗi sợ rất riêng.',
      palette: ['#0f1a1e', '#2f5866', '#c9e6e8'], motif: 2
    },
    {
      id: 'dune-part-two', title: 'Dune: Hành tinh cát 2', type: 'film', creator: 'Denis Villeneuve', year: 2024,
      platforms: ['max', 'vod'], tags: ['sci-fi', 'worldbuilding', 'cinematic', 'action'],
      mood: ['intense'], minutes: 166, score: 92,
      blurb: 'Sa mạc, quyền lực và lời tiên tri bị bẻ cong. Âm thanh lớn đến mức bạn cảm thấy cát trong cổ họng.',
      palette: ['#2a1e10', '#8a5a24', '#f0cf94'], motif: 5
    },
    {
      id: 'arcane-s2', title: 'Arcane — Mùa 2', type: 'series', creator: 'Netflix · Fortiche', year: 2024,
      platforms: ['netflix'], tags: ['animation', 'drama', 'fantasy', 'action'],
      mood: ['mellow', 'intense'], minutes: 420, score: 91,
      blurb: 'Hai chị em, hai thành phố, và một cuộc chiến không có người thắng. Hội họa Pháp gặp ngôn ngữ điện ảnh.',
      palette: ['#141424', '#3f3a8a', '#7fd6e8'], motif: 3
    },
    {
      id: 'past-lives', title: 'Past Lives', type: 'film', creator: 'Celine Song', year: 2023,
      platforms: ['vod', 'max'], tags: ['romance', 'drama', 'mellow'],
      mood: ['mellow'], minutes: 106, score: 91,
      blurb: 'Hai người bạn thời thơ ấu gặp lại sau hai mươi năm. Một bộ phim về những cuộc đời chưa từng xảy ra.',
      palette: ['#1a1a22', '#3f5266', '#e8c0b0'], motif: 0
    },
    {
      id: 'frieren', title: 'Frieren: Pháp sư tiễn táng', type: 'anime', creator: 'Madhouse', year: 2023,
      platforms: ['netflix'], tags: ['animation', 'fantasy', 'philosophy', 'mellow'],
      mood: ['mellow', 'calm'], minutes: 700, score: 92,
      blurb: 'Một nữ pháp sư sống lâu hơn đồng đội, học cách hiểu thời gian con người. Nhịp chậm, cảm xúc lớn.',
      palette: ['#16201a', '#3f6b4a', '#d8e0a0'], motif: 1
    },
    {
      id: 'the-bear', title: 'The Bear', type: 'series', creator: 'FX · Christopher Storer', year: 2022,
      platforms: ['disney', 'vod'], tags: ['drama', 'comedic', 'intense'],
      mood: ['intense'], minutes: 700, score: 89,
      blurb: 'Một bếp ăn nhỏ ở Chicago và những người không biết cách nói chuyện với nhau. Dựng phim cắt gấp, áp lực thật.',
      palette: ['#1e1413', '#6b2a24', '#e8c09a'], motif: 0
    },
    {
      id: 'scavengers-reign', title: 'Scavengers Reign', type: 'series', creator: 'Max · Joseph Bennett', year: 2023,
      platforms: ['max', 'netflix'], tags: ['animation', 'sci-fi', 'experimental', 'exploration'],
      mood: ['cerebral'], minutes: 300, score: 90,
      blurb: 'Một hành tinh sống, kỳ lạ và hoàn toàn không quan tâm đến con người. Sinh thái học hư cấu ở trình độ hiếm có.',
      palette: ['#101f1a', '#2f6b4a', '#c9f0a0'], motif: 3
    },
    {
      id: 'perfect-days', title: 'Perfect Days', type: 'film', creator: 'Wim Wenders', year: 2023,
      platforms: ['vod', 'max'], tags: ['drama', 'philosophy', 'chill'],
      mood: ['calm'], minutes: 124, score: 92,
      blurb: 'Một người dọn vệ sinh công cộng ở Tokyo và những ngày giống hệt nhau. Bộ phim yên tĩnh nhất năm, và cũng sâu nhất.',
      palette: ['#1c1f1a', '#4a5c3a', '#e8e2c0'], motif: 4
    },
    {
      id: 'pluto', title: 'Pluto', type: 'anime', creator: 'Genco · Naoki Urasawa', year: 2023,
      platforms: ['netflix'], tags: ['animation', 'sci-fi', 'mystery', 'philosophy'],
      mood: ['mellow', 'cerebral'], minutes: 400, score: 90,
      blurb: 'Robot chết, thám tử người tìm ra ai giết chúng. Một câu chuyện về lòng căm thù được viết bằng sự dịu dàng.',
      palette: ['#151a22', '#39485e', '#bed0e0'], motif: 1
    },
    {
      id: 'sable', title: 'Sable', type: 'game', creator: 'Shedworks', year: 2021,
      platforms: ['pc', 'ps5', 'xbox', 'switch'], tags: ['exploration', 'chill', 'philosophy', 'short'],
      mood: ['calm', 'mellow'], minutes: 900, score: 82,
      blurb: 'Một cô gái đi tìm danh tính trên sa mạc, không có kẻ thù nào. Đường nét Moebius và sự im lặng có chủ đích.',
      palette: ['#2a1e18', '#8a5a3a', '#f2d9a8'], motif: 4
    },
    {
      id: 'slay-the-princess', title: 'Slay the Princess', type: 'game', creator: 'Black Tabby Games', year: 2023,
      platforms: ['pc', 'switch', 'xbox', 'ps5'], tags: ['horror', 'story-rich', 'mystery', 'short'],
      mood: ['intense', 'cerebral'], minutes: 300, score: 87,
      blurb: 'Một căn nhà gỗ, một công chúa, một lời hứa. Mỗi lần chơi lại, câu chuyện biết bạn vừa ở đó.',
      palette: ['#1a1016', '#6b2438', '#e8b0b8'], motif: 2
    },
    {
      id: 'the-case-of-golden-idol', title: 'The Case of the Golden Idol', type: 'game', creator: 'Color Gray Games', year: 2022,
      platforms: ['pc', 'switch', 'mobile'], tags: ['puzzle', 'detective', 'crime', 'short'],
      mood: ['cerebral'], minutes: 480, score: 87,
      blurb: 'Mười hai vụ án, mười tám cái chết, và một cuốn sổ điền chỗ trống. Trò chơi trinh thám thuần logic.',
      palette: ['#e0d6bc', '#5a4a32', '#221a12'], motif: 1
    }
  ];

  CATALOG.forEach((item) => {
    const set = [];
    item.tags.forEach((tag) => {
      const genre = GENRE_BY_TAG[tag];
      if (genre && !set.includes(genre)) set.push(genre);
    });
    if (!set.length) set.push('story');
    item.genres = set;
  });

  window.VaultData = { PLATFORMS, TAGS, GENRES, GENRE_BY_TAG, MOODS, STATUSES, CATALOG };
})();
