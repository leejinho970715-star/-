export interface TrainLine {
  train_line_id: number;
  train_line_name: string;
  reg_id: string | null;
  reg_dt: string;
  upd_id: string | null;
  upd_dt: string;
  attach_id: number | null;
  logo_url?: string | null;
  logo_scale: number;
}

export interface TrainManage {
  train_manage_id: number;
  train_line_id: number;
  train_manage_title: string;
  year: number | null;
  file_path: string | null;
  position: "top" | "bottom";
  reg_id: string | null;
  reg_dt: string;
  upd_id: string | null;
  upd_dt: string;
}

export interface Train {
  train_id: number;
  train_line_id: number | null;
  title: string;
  year: number | null;
  dot_type: string | null;
  line_type: string | null;
  reg_id: string | null;
  reg_dt: string;
  upd_id: string | null;
  upd_dt: string;
}

export interface TrainRow {
  train_row_no: string;
  train_id: number;
  train_manage_id: number | null;
  train_row_type: string | null;
  train_row_control: string | null;
  train_row_year: number | null;
  train_row_country: string | null;
  train_row_company: string | null;
  etc: string | null;
  reg_id: string | null;
  reg_dt: string;
  upd_id: string | null;
  upd_dt: string;
}

export interface LineGroup {
  type: string;
  country: string;
  lines: {
    trainLineId: number;
    trainLineName: string;
    logoPath: string | null;
    logoScale: number;
  }[];
}

export interface TrainLineRow {
  train_line_id: number;
  train_line_name: string | null;
  train_line_type: string | null;
  attach_id: number | null;
  logo_scale: number | null;
}

export interface TrainManageRow {
  train_manage_id: number;
  title: string | null;
  year: string | null;
  hyper_link: string | null;
  attach_id: number | null;
  is_pinned?: boolean | null;
}

export interface AttachRow {
  attach_id: number;
  file_path: string;
}

export interface TrainBasicRow {
  train_id: number;
  title: string | null;
  year: string | null;
  display_type: string | null;
}

export interface TrainRowRecord {
  train_row_no: string;
  train_row_type: string | null;
  train_row_control: string | null;
  train_row_year: string | null;
  train_row_country: string | null;
  country_attach_id?: number | null; // 제작국기 (attach, 261130 #7)
  train_row_company: string | null;
  etc: string | null;
  bg_color: string | null;
  cell_bg_color: string | null;
  text_color: string | null;
  attach_id: number | null;
  train_composition_id: number | null;
}

export interface DotDetailData {
  manageList: {
    trainManageId: number;
    title: string;
    year: string | null;
    hyperLink: string | null;
    filePath: string | null;
    position: "top" | "bottom";
    isPinned: boolean;
  }[];
  detailList: {
    trainManageId: number;
    title: string | null;
    year: string | null;
    sectionTitle: string | null;
    sectionWidthAlign: boolean;
    sectionRemarkEnabled: boolean;
    sectionRemark: string | null;
    compositions: {
      entryKind?: "composition" | "spacer";
      dotAlign?: "left" | "center";
      layerCount?: number;
      remark?: string | null;
      compositionNo: string;
      displayType: "full" | "image_with_number" | "image_only";
      compositionImagePath: string | null;
      // 261122 #2: 레이어 1+ 차호사진 (layer_index → URL). 없으면 그 레이어는 차호사진 없음.
      layerImagePaths?: Record<number, string>;
      rowList: {
        itemKind?: "vehicle" | "divider";
        layerIndex?: number;
        trainRowNo: string;
        trainRowType: string | null;
        trainRowControl: string | null;
        trainRowYear: string | null;
        trainRowCountry: string | null;
        countryFlagPath?: string | null; // 제작국기 (261130 #7)
        trainRowCompany: string | null;
        etc: string | null;
        filePath: string | null;
        noBgColor: string | null;
        noTextColor: string | null;
        typeBgColor: string | null;
        typeTextColor: string | null;
        controlBgColor: string | null;
        controlTextColor: string | null;
        yearBgColor: string | null;
        yearTextColor: string | null;
      }[];
    }[];
  }[];
}
