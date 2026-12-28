  const languages=['zh-TW','zh-CN','en','ja','ko'];
  let locale=0;
  const words=new Map([
    ['開機啟動','开机启动','Start with Windows','自動起動','자동 시작'],
    ['登入 Windows 時自動啟動','登录 Windows 时自动启动','Launch when you sign in to Windows','Windows ログイン時に起動','Windows 로그인 시 실행'],
    ['僅適用於 Windows 桌面版','仅适用于 Windows 桌面版','Available in the Windows desktop app','Windows デスクトップ版のみ','Windows 데스크톱 앱에서만 사용 가능'],
    ['正在確認設定…','正在确认设置…','Checking settings…','設定を確認中…','설정 확인 중…'],
    ['無法確認設定，請重新開啟設定','无法确认设置，请重新打开设置','Could not verify. Reopen Settings to retry.','確認できません。設定を開き直してください。','확인하지 못했습니다. 설정을 다시 여세요.'],
    ['正在準備 3D 場景，首次載入可能較久','正在准备 3D 场景，首次加载可能较久','Preparing 3D scene. The first load may take longer.','3D シーンを準備中です。初回は時間がかかる場合があります。','3D 장면 준비 중입니다. 처음에는 시간이 더 걸릴 수 있습니다.'],
    ['仍在載入，可隨時停止或切換桌布','仍在加载，可随时停止或切换壁纸','Still loading. You can cancel or switch wallpapers.','読み込み中です。中止や壁紙の変更もできます。','계속 불러오는 중입니다. 취소하거나 배경을 바꿀 수 있습니다.'],
    ['無法載入場景，請重試或確認 WebGL 2 支援','无法加载场景，请重试或确认 WebGL 2 支持','Scene unavailable. Retry or check WebGL 2 support.','読み込めません。再試行するか WebGL 2 の対応状況を確認してください。','불러올 수 없습니다. 다시 시도하거나 WebGL 2 지원을 확인하세요.'],
    ['重試 3D','重试 3D','Retry 3D','3D を再試行','3D 다시 시도'],
    ['原螢幕已離線。切換到單螢幕模式並套用到目前的主螢幕？', '原屏幕已离线。切换到单屏模式并应用到当前主屏幕？', 'The selected display is offline. Switch to single-display mode and apply to the current primary display?', '選択した画面はオフラインです。単一画面モードに切り替え、現在のメイン画面に適用しますか？', '선택한 화면이 오프라인입니다. 단일 화면 모드로 전환하고 현재 기본 화면에 적용할까요?'],
    ['選擇螢幕','选择屏幕','Choose a display','画面を選択','디스플레이 선택'],
    ['指定螢幕','指定屏幕','One display','単一画面','한 화면'],
    ['各自獨立','各自独立','Independent','個別','개별'],
    ['同步顯示','同步显示','Duplicate','複製','복제'],
    ['跨螢幕延伸','跨屏延伸','Span','画面をまたぐ','확장'],
    ['所有螢幕','所有屏幕','All displays','すべての画面','모든 화면'],
    ['主螢幕','主屏幕','Primary','メイン','기본'],
    ['取消','取消','Cancel','キャンセル','취소'],
    ['還原','还原','Restore','復元','복원'],
    ['記住選擇','记住选择','Remember my choice','選択を記憶','선택 기억'],
    ['下次重新選擇螢幕','下次重新选择屏幕','Ask for display next time','次回画面を選択','다음에 화면 다시 선택'],

    ['已隱藏','已隐藏','Hidden','非表示','숨김'],
    ['隱藏','隐藏','Hide','非表示にする','숨기기'],
    ['顯示','显示','Show','表示する','표시'],
    ['無法儲存顯示設定','无法保存显示设置','Could not save visibility','表示設定を保存できません','표시 설정 저장 실패'],
    ['所有桌布已隱藏','所有壁纸已隐藏','All wallpapers hidden','すべて非表示','모두 숨김'],
    ["暮色森林", "暮色森林", "Twilight Forest", "夕暮れの森", "황혼의 숲"],
    ["城市夜景", "城市夜景", "City Lights", "街の夜景", "도시 야경"],
    ["霓虹未來城", "霓虹未来城", "Neon Metropolis", "ネオン未来都市", "네온 미래 도시"],
    ["蔚藍海灣", "蔚蓝海湾", "Azure Bay", "紺碧の湾", "푸른 만"],
    ["雪山晨曦", "雪山晨曦", "Alpine Dawn", "雪山の夜明け", "설산의 새벽"],
    ["沙漠銀河", "沙漠银河", "Desert Milky Way", "砂漠の天の川", "사막의 은하수"],
    ["湖畔夕照", "湖畔夕照", "Golden Lakeside", "湖畔の夕日", "호숫가의 노을"],

    ['已安裝','已安装','Installed','インストール済み','설치됨'],
    ['安裝','安装','Install','インストール','설치'],
    ['安裝中…','安装中…','Installing…','処理中…','설치 중…'],
    ['橋下河燈','桥下河灯','River Lanterns','橋下の灯籠','다리 아래 등불'],
    ['極光雪鎮','极光雪镇','Aurora Village','極光の雪町','오로라 설경'],
    ['雨夜便利店','雨夜便利店','Midnight Store','雨夜のコンビニ','빗속 편의점'],
    ['帆船進港','帆船进港','Sail into Port','帆船の入港','항구의 범선'],
    ['月夜雲海','月夜云海','Moonlit Clouds','月夜の雲海','달빛 운해'],
    ['海面反光','海面反光','Ocean Reflections','海面の輝き','바다의 반짝임'],
    ['3D 桌布音效','3D 壁纸音效','3D wallpaper sound','3D 壁紙の音','3D 배경화면 소리'],
    ["星環臥室", "星环卧室", "Orbit at Dusk", "星環の寝室", "별고리 침실"],
    ["櫻花列車", "樱花列车", "Cherry Blossom Express", "桜の列車", "벚꽃 열차"],
    ["幻光蓮池", "幻光莲池", "Luminous Lotus Pond", "光の蓮池", "빛나는 연못"],
    ["落日峽谷", "落日峡谷", "Sunset Canyon", "夕日の峡谷", "노을 협곡"],
    ["星野營火", "星野营火", "Campfire Under Stars", "星空の焚き火", "별밤의 모닥불"],
    ["晴空風車", "晴空风车", "Summer Windmill", "夏空の風車", "여름 하늘 풍차"],
    ["水鄉天燈", "水乡天灯", "Lanterns on the Canal", "水郷の灯り", "수향의 풍등"],
    ["雪夜木屋", "雪夜木屋", "Snowbound Cabin", "雪夜の山小屋", "눈 내리는 오두막"],
    ["藍光潮汐", "蓝光潮汐", "Glowing Tides", "青く光る波", "푸른빛 파도"],
    ["雲端王城", "云端王城", "Castle Above the Clouds", "雲上の王城", "구름 위의 성"],
    ["竹林幽徑", "竹林幽径", "Bamboo Sanctuary", "竹林の小径", "대숲 오솔길"],

    ['還原原始桌布','还原原始壁纸','Restore original wallpaper','元の壁紙に戻す','기존 배경화면 복원'],
    ['還原中…','正在还原…','Restoring…','復元中…','복원 중…'],
    ['已還原原始桌布','已还原原始壁纸','Original wallpaper restored','元の壁紙に戻しました','기존 배경화면 복원 완료'],
    ['尚未確認還原','尚未确认还原','Restore unconfirmed','復元を確認できません','복원 미확인'],
    ['上一頁','上一页','Previous page','前のページ','이전 페이지'],
    ['下一頁','下一页','Next page','次のページ','다음 페이지'],
    ['語言','语言','Language','言語','언어'],
    ['全部','全部','All','すべて','전체'],
    ['氛圍風景','氛围风景','Scenery','風景','풍경'],
    ['3D 場景','3D 场景','3D Scenes','3D シーン','3D 장면'],
    ['設定','设置','Settings','設定','설정'],
    ['最近使用','最近使用','Recent','最近使用','최근 사용'],
    ['生活','生活','Life','暮らし','일상'],
    ['奇幻','奇幻','Fantasy','幻想','판타지'],
    ['自然','自然','Nature','自然','자연'],
    ['城市','城市','City','都市','도시'],
    ['星空','星空','Starry sky','星空','별밤'],
    ['冒險','冒险','Adventure','冒険','모험'],
    ['魔法','魔法','Magic','魔法','마법'],
    ['四季','四季','Seasons','四季','계절'],
    ['居民','居民','Townsfolk','住民','주민'],
    ['荒野','荒野','Wilds','荒野','야생'],
    ['套用','应用','Apply','適用','적용'],
    ['桌布庫','壁纸库','Wallpapers','壁紙一覧','배경화면'],
    ['桌布總覽','壁纸总览','Browse wallpapers','壁紙を探す','배경화면 둘러보기'],
    ['搜尋桌布','搜索壁纸','Search wallpapers','壁紙を検索','배경화면 검색'],
    ['匯入作品','导入作品','Import','取り込む','가져오기'],
    ['匯入檔案','导入文件','Import file','ファイルを追加','파일 가져오기'],
    ['匯入資料夾','导入文件夹','Import folder','フォルダーを追加','폴더 가져오기'],
    ['上一張','上一张','Previous','前へ','이전'],
    ['下一張','下一张','Next','次へ','다음'],
    ['關閉','关闭','Close','閉じる','닫기'],
    ['▷ 播放 3D','▷ 播放 3D','▷ Play 3D','▷ 3D 再生','▷ 3D 재생'],
    ['停止載入','停止加载','Cancel loading','読み込み中止','로딩 취소'],
    ['停止預覽','停止预览','Stop preview','プレビュー停止','미리보기 중지'],
    ['尚無符合的桌布','暂无符合的壁纸','No matches','該当なし','검색 결과 없음'],
    ['已儲存桌布','已保存壁纸','Wallpaper saved','壁紙を保存しました','배경화면 저장됨'],
    ['儲存中…','保存中…','Saving…','保存中…','저장 중…'],
    ['已取消','已取消','Canceled','キャンセルしました','취소됨'],
    ['確認套用到目前的螢幕配置？','确认应用到当前屏幕配置？','Apply to the current displays?','現在の画面に適用しますか？','현재 화면에 적용할까요?'],
    ['支援 HTML、.vibe 和 SDK 資料夾。僅匯入可信任的作品。','支持 HTML、.vibe 和 SDK 文件夹。仅导入可信的作品。','HTML, .vibe or SDK folder. Import trusted work only.','HTML、.vibe、SDK フォルダー。信頼できる作品のみ。','HTML, .vibe, SDK 폴더. 신뢰하는 작품만 가져오세요.'],
    ['設定剛有變更，請再按一次套用','设置已更改，请再次应用','Settings changed. Apply again.','設定が変更されました。再度適用してください。','설정이 변경되었습니다. 다시 적용하세요.'],
    ['儲存未確認','保存未确认','Save unconfirmed','保存を確認できません','저장 확인 실패'],
    ['無法讀取設定，套用時將重試','无法读取设置，应用时将重试','Settings unavailable. Will retry on apply.','設定を読み込めません。適用時に再試行します。','설정을 읽지 못했습니다. 적용 시 다시 시도합니다.'],
    ['拉拉與飛行城','拉拉与飞行城','Lara and the flying city','ララと空飛ぶ街','라라와 하늘 도시'],
    ['金兔酒館之夜','金兔酒馆之夜','An evening at the Gilded Hare','金兎亭の夜','황금 토끼 여관의 밤'],
    ['夕照泳池','夕照泳池','Sunset pool','夕映えのプール','노을빛 수영장'],
    ['雨夜街角','雨夜街角','Rainy corner','雨夜の街角','비 내리는 거리'],
    ['溪谷小鎮','溪谷小镇','Valley town','谷の町','계곡 마을'],
    ['極光山湖','极光山湖','Aurora lake','オーロラの湖','오로라 호수']
  ].map(row=>[row[0],row]));
  const scenes={
    "moss-panorama": ["晨昏小鎮全景","晨昏小镇全景","Town Panorama","朝と夜の街の全景","마을의 낮과 밤 전경"],
    "moss-cloudwake": ["赤銅蒼鷺", "赤铜苍鹭", "The Copper Heron", "銅のアオサギ", "구릿빛 왜가리"],
    "moss-smallshadow": ["小小的影子", "小小的影子", "A smaller shadow", "小さな影", "작은 그림자"],
    "moss-echoes": ["兩個音符，一段旋律", "两个音符，一段旋律", "Two notes, then a tune", "二つの音から旋律へ", "두 음에서 피어난 선율"],
    "moss-miststair": ["霧階亮燈時", "雾阶亮灯时", "Miststair lights up", "霧の階段に灯がともる", "안개 계단에 불이 켜지면"],
    "moss-solo": ["微聲引路", "微声引路", "The little voice leads", "小さな声の導き", "작은 목소리의 인도"],
    "moss-ivorybell": ["空中花園", "空中花园", "The hanging gardens", "空中庭園", "공중 정원"],
    "moss-choirhall": ["潮汐合唱團", "潮汐合唱团", "Choir of Tides", "潮の合唱団", "밀물의 합창단"],
    "moss-beforestrike": ["柳樹小屋", "柳树小屋", "Willow House", "柳の家", "버드나무 집"],
    "moss-breach": ["屋頂塌了", "屋顶塌了", "The roof gives way", "崩れ落ちる屋根", "무너진 지붕"],
    "moss-derrick": ["第一根新樑", "第一根新梁", "The first new beam", "最初の新しい梁", "첫 새 들보"],
    "moss-tealroof": ["另一種藍", "另一种蓝", "A different shade of blue", "もう一つの青", "또 다른 푸른빛"],
    "moss-beacon": ["照亮家的燈塔", "照亮家的灯塔", "A beacon for the house", "家を照らす灯台", "집을 비추는 등대"],
    "moss-aftermath": ["春又來", "春又来", "Another spring", "再びの春", "다시 찾아온 봄"],
    "moss-soundings": ["河底之海", "河底之海", "A sea beneath the river", "川の下の海", "강 아래의 바다"],
    "moss-petals": ["花瓣渡口", "花瓣渡口", "The petal crossing", "花びらの渡し場", "꽃잎 나루터"],
    "moss-silk": ["她的織布機", "她的织布机", "A loom of her own", "彼女だけの織機", "그녀만의 베틀"],
    "moss-sails": ["潮汐的家", "潮汐的家", "A home for the tide", "潮の帰る家", "밀물의 보금자리"],
    "moss-hours": ["星辰之屋", "星辰之屋", "A house for the stars", "星々の家", "별들의 집"],
    "moss-offerings": ["求和的禮物", "求和的礼物", "A peace offering", "仲直りの贈り物", "화해의 선물"],
    "moss-loom": ["河流的顏色", "河流的颜色", "The colour of the river", "川の色", "강물의 빛깔"],
    "moss-tradehall": ["黃銅砝碼", "黄铜砝码", "A weight in brass", "真鍮の分銅", "황동 추"],
    "moss-spine": ["白骨大教堂", "白骨大教堂", "A cathedral of bone", "骨の大聖堂", "뼈의 대성당"],
    "moss-wildlace": ["絲線留下的痕跡", "丝线留下的痕迹", "What the silk left behind", "絹糸が残したもの", "비단이 남긴 흔적"],
    "moss-crossing": ["青銅之夜", "青铜之夜", "The night of bronze", "青銅の夜", "청동의 밤"],
    "moss-bedtime": ["再說一個故事", "再说一个故事", "One more story", "もう一つの物語", "이야기 하나 더"],
    "moss-tidevault": ["守護者的珍藏", "守护者的珍藏", "The keeper’s treasures", "番人の宝物", "수호자의 보물"],
    "moss-eclipse": ["暗夜王冠", "暗夜王冠", "A crown of darkness", "闇の王冠", "어둠의 왕관"],
    "moss-tidecalling": ["茶杯裡的海", "茶杯里的海", "The sea in a teacup", "ティーカップの中の海", "찻잔 속 바다"],
    "moss-hearthsong": ["火焰合唱團", "火焰合唱团", "A choir of flames", "炎の合唱団", "불꽃 합창단"],
    "moss-greenweaving": ["腳下的花園", "脚下的花园", "A garden underfoot", "足もとの庭", "발밑의 정원"],
    "moss-starlore": ["一捧星光", "一捧星光", "A handful of stars", "手のひらの星々", "한 줌의 별"],
    "moss-lanterns": ["許願之河", "许愿之河", "The river of wishes", "願いの川", "소원의 강"],
    "moss-clock": ["鐘錶匠的祕密", "钟表匠的秘密", "The clockmaker’s secret", "時計職人の秘密", "시계공의 비밀"],
    "moss-harbour": ["帶赤浪回家", "带赤浪回家", "Bringing Redwake home", "赤波を連れて帰る", "붉은 물결을 집으로"],
    "moss-orrery": ["星落之翼", "星落之翼", "The wings of Starfall", "星降りの翼", "별똥별의 날개"],
    "moss-lilies": ["掌心裡的夏天", "掌心里的夏天", "A summer in miniature", "小さな夏", "작은 여름"],
    "moss-vows": ["禮拜堂鐘下", "礼拜堂钟下", "Beneath the chapel bells", "礼拝堂の鐘の下で", "예배당 종 아래"],
    "moss-borealis": ["北極光", "北极光", "The northern lights", "北のオーロラ", "북극광"],
    "moss-firelight": ["火焰之環", "火焰之环", "A ring of fire", "炎の輪", "불의 고리"],
    "moss-theatre": ["銀蘋果", "银苹果", "The silver apple", "銀のリンゴ", "은빛 사과"],
    "moss-festival": ["漫天火花", "漫天火花", "A sky full of sparks", "空いっぱいの火花", "하늘 가득 불꽃"],
    "moss-garden": ["玫瑰守護者", "玫瑰守护者", "The rose keepers", "バラの番人たち", "장미의 수호자들"],
    "moss-flight": ["乘著札里斯之翼", "乘着扎里斯之翼", "On the wings of Zarys", "ザリスの翼に乗って", "자리스의 날개를 타고"],
    "moss-ruins": ["碧綠洗禮池", "碧绿洗礼池", "The Turquoise Font", "青緑の洗礼盤", "청록빛 세례대"],
    "moss-escort": ["淺灘的朋友", "浅滩的朋友", "A friend at the ford", "浅瀬の友だち", "여울의 친구"],
    "moss-winter": ["尖塔初雪", "尖塔初雪", "Snow on the spires", "尖塔に積もる雪", "첨탑 위의 눈"],
    "moss-monster": ["不安的休戰", "不安的休战", "An uneasy truce", "束の間の停戦", "불안한 휴전"],
    "moss-war": ["邊境守望", "边境守望", "The border watch", "国境の見張り", "국경의 파수꾼"],
    "moss-wizard": ["讀星人", "读星人", "The star reader", "星を読む人", "별을 읽는 이"],
    "moss-inn": ["晚餐的五個座位", "晚餐的五个座位", "Five places at supper", "夕食の五つの席", "저녁 식탁의 다섯 자리"],
    "moss-bridge": ["劇團來了", "剧团来了", "The players arrive", "旅一座がやって来た", "극단이 왔다"],
    "moss-aurora": ["銀色長槍", "银色长枪", "The Silver Lance", "銀の槍", "은빛 창"],
    "moss-summer": ["大麥之路", "大麦之路", "The barley road", "大麦の道", "보리밭 길"],
    "moss-dawn": ["第一個清晨", "第一个清晨", "The first morning", "初めての朝", "첫 아침"]
  };

  const t=key=>words.get(key)?.[locale]??key;
  const titleOf=i=>{
    const [key,name]=items[i];
    return key.startsWith('local-')?name:scenes[key]?.[locale]??t(name);
  };
  const preferences=q('#preferences');
  const options=[...preferences.querySelectorAll('button[lang]')];
  const labels=[...root.querySelectorAll('[aria-label]')].map(el=>[el,el.getAttribute('aria-label')]);
  const fixed=['#settingsTitle','#startupLabel','#displayLabel','#resetDisplays','#soundLabel','#restore','#languageLabel','#applyLabel','#pick-file','#pick-folder','#hint','#drawerTitle'].map(s=>[q(s),q(s).textContent]);
  function translate(){
    document.documentElement.lang=languages[locale];
    options.forEach((option,index)=>option.setAttribute('aria-pressed',index===locale));
    document.title='Vibe Wallpaper · '+t('桌布庫');
    host.setAttribute('aria-label',t('桌布庫'));
    for(const [el,key] of labels)el.setAttribute('aria-label',t(key));
    for(const [el,key] of fixed)el.textContent=t(key);
    search.placeholder=t('搜尋桌布');
    q('h1').textContent=indices().length?titleOf(current):t('所有桌布已隱藏');
    renderPreviewStatus();
    for(const b of q('#filters').children)b.textContent=t(b.dataset.filter);
    strip(series);refreshAction();
    revealSelection();
    msg.textContent='';
  }
  const saved=localStorage.getItem('atmos.gallery.locale');
  locale=Math.max(0,languages.indexOf(saved));
  options.forEach((option,index)=>{
    option.onclick=()=>{
      locale=index;
      localStorage.setItem('atmos.gallery.locale',languages[index]);
      translate();
      preferences.hidePopover();
      q('#settings').focus();
    };
  });
