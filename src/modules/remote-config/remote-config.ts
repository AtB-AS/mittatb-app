import {getAll, getRemoteConfig} from '@react-native-firebase/remote-config';
import {ENABLE_TICKETING} from '@env';
import {
  MAPBOX_API_TOKEN,
  MAPBOX_NSR_SOURCE_LAYER_ID,
  MAPBOX_NSR_TILESET_ID,
  MAPBOX_USER_NAME,
} from '@env';

export type RemoteConfig = {
  default_map_filter: string;
  disable_email_field_in_profile_page: boolean;
  disable_travelcard: boolean;
  enable_activate_ticket_now: boolean;
  enable_apple_pay: boolean;
  /**
   * Configuration whether the app should use auto sale or not when reserving
   * ticket. Auto sale means that there is no need for capturing the
   * transaction.
   */
  enable_auto_sale: boolean;
  enable_bonus: boolean;
  enable_car_sharing_in_map: boolean;
  enable_city_bikes_in_map: boolean;
  enable_event_stream: boolean;
  enable_event_stream_fare_contracts: boolean;
  enable_experimental_features: boolean;
  enable_extended_onboarding: boolean;
  enable_flexible_transport: boolean;
  enable_from_travel_search_to_ticket_boat: boolean;
  enable_from_travel_search_to_ticket: boolean;
  enable_geofencing_zones: boolean;
  enable_geofencing_zones_as_tiles: boolean;
  enable_google_pay: boolean;
  enable_intercom: boolean;
  enable_loading_screen: boolean;
  enable_map_3d: boolean;
  enable_map_pitch: boolean;
  enable_map_tile_preloading: boolean;
  enable_non_transit_trip_search: boolean;
  enable_nynorsk: boolean;
  enable_new_token_barcode: boolean;
  enable_new_token_barcode_base64: boolean;
  enable_on_behalf_of: boolean;
  enable_onboarding_login: boolean;
  enable_only_stop_places_checkbox: boolean;
  enable_parking_violations_reporting: boolean;
  enable_payment_agreement_onboarding_checkbox: boolean;
  enable_payment_agreement_onboarding_dots: boolean;
  enable_posthog: boolean;
  enable_posthog_session_replay: boolean;
  enable_push_notifications: boolean;
  enable_refunds: boolean;
  enable_save_trips: boolean;
  enable_save_trips_on_purchase: boolean;
  enable_server_time: boolean;
  enable_shmo_deep_integration_citybike: boolean;
  enable_shmo_pause_button: boolean;
  enable_show_cancelled_departures: boolean;
  enable_show_valid_time_info: boolean;
  enable_surface_view_map: boolean;
  enable_ticket_information: boolean;
  enable_ticket_transfer: boolean;
  enable_ticketing: boolean;
  enable_feide_connection: boolean;
  enable_tips_and_information: boolean;
  enable_token_fallback_on_timeout: boolean;
  enable_token_fallback: boolean;
  enable_travel_aid_stop_button: boolean;
  enable_travel_aid: boolean;
  enable_vehicles_in_map: boolean;
  enable_vipps_login: boolean;
  enable_vipps_payment_agreements: boolean;
  enable_virtual_stations: boolean;
  enable_in_app_review: boolean;
  enable_in_app_review_for_announcements: boolean;
  enable_smart_park_and_ride: boolean;
  enable_harbor_distances_api: boolean;
  booking_grace_period_seconds: number;
  flex_booking_number_of_days_available: number;
  flex_ticket_url: string;
  live_vehicle_stale_threshold: number;
  loading_screen_delay_ms: number;
  map_max_pitch: number;
  mapbox_api_token: string;
  mapbox_nsr_source_layer_id: string;
  mapbox_nsr_tileset_id: string;
  mapbox_user_name: string;
  minimum_app_version: string;
  service_disruption_url: string;
  token_timeout_in_seconds: number;
  use_product_api_v2: boolean;
  use_trygg_overgang_qr_code: boolean;
};

export const defaultRemoteConfig: RemoteConfig = {
  default_map_filter: JSON.stringify({
    mobility: {
      CAR: {showAll: true},
      SCOOTER: {showAll: true},
      BICYCLE: {showAll: true},
    },
  }),
  disable_email_field_in_profile_page: false,
  disable_travelcard: false,
  enable_activate_ticket_now: false,
  enable_apple_pay: false,
  enable_auto_sale: false,
  enable_bonus: false,
  enable_car_sharing_in_map: false,
  enable_city_bikes_in_map: false,
  enable_extended_onboarding: false,
  enable_experimental_features: true,
  enable_flexible_transport: false,
  enable_from_travel_search_to_ticket_boat: false,
  enable_from_travel_search_to_ticket: false,
  enable_geofencing_zones: false,
  enable_geofencing_zones_as_tiles: false,
  enable_google_pay: false,
  enable_intercom: false,
  enable_loading_screen: true,
  enable_map_3d: true,
  enable_map_pitch: false,
  enable_map_tile_preloading: false,
  enable_non_transit_trip_search: true,
  enable_new_token_barcode: false,
  enable_new_token_barcode_base64: false,
  enable_nynorsk: true,
  enable_on_behalf_of: false,
  enable_onboarding_login: true,
  enable_only_stop_places_checkbox: false,
  enable_parking_violations_reporting: false,
  enable_payment_agreement_onboarding_checkbox: false,
  enable_payment_agreement_onboarding_dots: false,
  enable_posthog: false,
  enable_posthog_session_replay: false,
  enable_push_notifications: false,
  enable_refunds: true,
  enable_save_trips: true,
  enable_save_trips_on_purchase: false,
  enable_server_time: true,
  enable_shmo_deep_integration_citybike: false,
  enable_shmo_pause_button: false,
  enable_show_cancelled_departures: false,
  enable_show_valid_time_info: true,
  enable_surface_view_map: true,
  enable_ticket_information: false,
  enable_ticket_transfer: false,
  enable_ticketing: !!JSON.parse(ENABLE_TICKETING || 'false'),
  enable_feide_connection: false,
  enable_event_stream: false,
  enable_event_stream_fare_contracts: false,
  enable_tips_and_information: false,
  enable_token_fallback_on_timeout: true,
  enable_token_fallback: true,
  enable_travel_aid_stop_button: false,
  enable_travel_aid: false,
  enable_vehicles_in_map: false,
  enable_vipps_login: false,
  enable_vipps_payment_agreements: false,
  enable_virtual_stations: false,
  enable_in_app_review: false,
  enable_in_app_review_for_announcements: false,
  enable_smart_park_and_ride: false,
  enable_harbor_distances_api: false,
  booking_grace_period_seconds: 0,
  flex_booking_number_of_days_available: 7,
  flex_ticket_url: '',
  live_vehicle_stale_threshold: 15,
  loading_screen_delay_ms: 200,
  map_max_pitch: 65,
  mapbox_api_token: MAPBOX_API_TOKEN,
  mapbox_nsr_source_layer_id: MAPBOX_NSR_SOURCE_LAYER_ID,
  mapbox_nsr_tileset_id: MAPBOX_NSR_TILESET_ID,
  mapbox_user_name: MAPBOX_USER_NAME,
  minimum_app_version: '',
  service_disruption_url: '',
  token_timeout_in_seconds: 10,
  use_product_api_v2: false,
  use_trygg_overgang_qr_code: false,
};

export type RemoteConfigKeys = keyof RemoteConfig;

export function getConfig(): RemoteConfig {
  const values = getAll(getRemoteConfig());

  const default_map_filter =
    values['default_map_filter']?.asString() ??
    defaultRemoteConfig.default_map_filter;
  const disable_email_field_in_profile_page =
    values['disable_email_field_in_profile_page']?.asBoolean() ?? false;
  const disable_travelcard =
    values['disable_travelcard']?.asBoolean() ??
    defaultRemoteConfig.disable_travelcard;
  const enable_activate_ticket_now =
    values['enable_activate_ticket_now']?.asBoolean() ??
    defaultRemoteConfig.enable_activate_ticket_now;
  const enable_apple_pay =
    values['enable_apple_pay']?.asBoolean() ??
    defaultRemoteConfig.enable_apple_pay;
  const enable_auto_sale =
    values['enable_auto_sale']?.asBoolean() ??
    defaultRemoteConfig.enable_auto_sale;
  const enable_bonus =
    values['enable_bonus']?.asBoolean() ?? defaultRemoteConfig.enable_bonus;
  const enable_car_sharing_in_map =
    values['enable_car_sharing_in_map']?.asBoolean() ??
    defaultRemoteConfig.enable_car_sharing_in_map;
  const enable_city_bikes_in_map =
    values['enable_city_bikes_in_map']?.asBoolean() ??
    defaultRemoteConfig.enable_city_bikes_in_map;
  const enable_event_stream =
    values['enable_event_stream']?.asBoolean() ??
    defaultRemoteConfig.enable_event_stream;
  const enable_event_stream_fare_contracts =
    values['enable_event_stream_fare_contracts']?.asBoolean() ??
    defaultRemoteConfig.enable_event_stream_fare_contracts;
  const enable_experimental_features =
    values['enable_experimental_features']?.asBoolean() ??
    defaultRemoteConfig.enable_experimental_features;
  const enable_extended_onboarding =
    values['enable_extended_onboarding']?.asBoolean() ??
    defaultRemoteConfig.enable_extended_onboarding;
  const enable_flexible_transport =
    values['enable_flexible_transport']?.asBoolean() ??
    defaultRemoteConfig.enable_flexible_transport;
  const enable_from_travel_search_to_ticket =
    values['enable_from_travel_search_to_ticket']?.asBoolean() ??
    defaultRemoteConfig.enable_from_travel_search_to_ticket;
  const enable_from_travel_search_to_ticket_boat =
    values['enable_from_travel_search_to_ticket_boat']?.asBoolean() ??
    defaultRemoteConfig.enable_from_travel_search_to_ticket_boat;
  const enable_geofencing_zones =
    values['enable_geofencing_zones']?.asBoolean() ??
    defaultRemoteConfig.enable_geofencing_zones;
  const enable_geofencing_zones_as_tiles =
    values['enable_geofencing_zones_as_tiles']?.asBoolean() ??
    defaultRemoteConfig.enable_geofencing_zones_as_tiles;
  const enable_google_pay =
    values['enable_google_pay']?.asBoolean() ??
    defaultRemoteConfig.enable_google_pay;
  const enable_intercom = values['enable_intercom']?.asBoolean() ?? false;
  const enable_loading_screen =
    values['enable_loading_screen']?.asBoolean() ??
    defaultRemoteConfig.enable_loading_screen;
  const enable_map_3d =
    values['enable_map_3d']?.asBoolean() ?? defaultRemoteConfig.enable_map_3d;
  const enable_map_pitch =
    values['enable_map_pitch']?.asBoolean() ??
    defaultRemoteConfig.enable_map_pitch;
  const enable_map_tile_preloading =
    values['enable_map_tile_preloading']?.asBoolean() ??
    defaultRemoteConfig.enable_map_tile_preloading;
  const enable_non_transit_trip_search =
    values['enable_non_transit_trip_search']?.asBoolean() ??
    defaultRemoteConfig.enable_non_transit_trip_search;
  const enable_new_token_barcode =
    values['enable_new_token_barcode']?.asBoolean() ??
    defaultRemoteConfig.enable_new_token_barcode;
  const enable_new_token_barcode_base64 =
    values['enable_new_token_barcode_base64']?.asBoolean() ??
    defaultRemoteConfig.enable_new_token_barcode_base64;
  const enable_nynorsk =
    values['enable_nynorsk']?.asBoolean() ?? defaultRemoteConfig.enable_nynorsk;
  const enable_on_behalf_of =
    values['enable_on_behalf_of']?.asBoolean() ??
    defaultRemoteConfig.enable_on_behalf_of;
  const enable_onboarding_login =
    values['enable_onboarding_login']?.asBoolean() ??
    defaultRemoteConfig.enable_onboarding_login;
  const enable_only_stop_places_checkbox =
    values['enable_only_stop_places_checkbox']?.asBoolean() ??
    defaultRemoteConfig.enable_only_stop_places_checkbox;
  const enable_parking_violations_reporting =
    values['enable_parking_violations_reporting']?.asBoolean() ??
    defaultRemoteConfig.enable_parking_violations_reporting;
  const enable_payment_agreement_onboarding_checkbox =
    values['enable_payment_agreement_onboarding_checkbox']?.asBoolean() ??
    defaultRemoteConfig.enable_payment_agreement_onboarding_checkbox;
  const enable_payment_agreement_onboarding_dots =
    values['enable_payment_agreement_onboarding_dots']?.asBoolean() ??
    defaultRemoteConfig.enable_payment_agreement_onboarding_dots;
  const enable_posthog =
    values['enable_posthog']?.asBoolean() ?? defaultRemoteConfig.enable_posthog;
  const enable_posthog_session_replay =
    values['enable_posthog_session_replay']?.asBoolean() ??
    defaultRemoteConfig.enable_posthog_session_replay;
  const enable_push_notifications =
    values['enable_push_notifications']?.asBoolean() ??
    defaultRemoteConfig.enable_push_notifications;
  const enable_refunds =
    values['enable_refunds']?.asBoolean() ?? defaultRemoteConfig.enable_refunds;
  const enable_save_trips =
    values['enable_save_trips']?.asBoolean() ??
    defaultRemoteConfig.enable_save_trips;
  const enable_save_trips_on_purchase =
    values['enable_save_trips_on_purchase']?.asBoolean() ??
    defaultRemoteConfig.enable_save_trips_on_purchase;
  const enable_server_time =
    values['enable_server_time']?.asBoolean() ??
    defaultRemoteConfig.enable_server_time;
  const enable_shmo_deep_integration_citybike =
    values['enable_shmo_deep_integration_citybike']?.asBoolean() ??
    defaultRemoteConfig.enable_shmo_deep_integration_citybike;
  const enable_shmo_pause_button =
    values['enable_shmo_pause_button']?.asBoolean() ??
    defaultRemoteConfig.enable_shmo_pause_button;
  const enable_show_cancelled_departures =
    values['enable_show_cancelled_departures']?.asBoolean() ??
    defaultRemoteConfig.enable_show_cancelled_departures;
  const enable_show_valid_time_info =
    values['enable_show_valid_time_info']?.asBoolean() ??
    defaultRemoteConfig.enable_show_valid_time_info;
  const enable_surface_view_map =
    values['enable_surface_view_map']?.asBoolean() ??
    defaultRemoteConfig.enable_surface_view_map;
  const enable_ticket_information =
    values['enable_ticket_information']?.asBoolean() ??
    defaultRemoteConfig.enable_ticket_information;
  const enable_ticket_transfer =
    values['enable_ticket_transfer']?.asBoolean() ??
    defaultRemoteConfig.enable_ticket_transfer;
  const enable_ticketing = values['enable_ticketing']?.asBoolean() ?? false;
  const enable_feide_connection =
    values['enable_feide_connection']?.asBoolean() ??
    defaultRemoteConfig.enable_feide_connection;
  const enable_tips_and_information =
    values['enable_tips_and_information']?.asBoolean() ??
    defaultRemoteConfig.enable_tips_and_information;
  const enable_token_fallback =
    values['enable_token_fallback']?.asBoolean() ??
    defaultRemoteConfig.enable_token_fallback;
  const enable_token_fallback_on_timeout =
    values['enable_token_fallback_on_timeout']?.asBoolean() ??
    defaultRemoteConfig.enable_token_fallback_on_timeout;
  const enable_travel_aid =
    values['enable_travel_aid']?.asBoolean() ??
    defaultRemoteConfig.enable_travel_aid;
  const enable_travel_aid_stop_button =
    values['enable_travel_aid_stop_button']?.asBoolean() ??
    defaultRemoteConfig.enable_travel_aid_stop_button;
  const enable_vehicles_in_map =
    values['enable_vehicles_in_map']?.asBoolean() ??
    defaultRemoteConfig.enable_vehicles_in_map;
  const enable_vipps_login =
    values['enable_vipps_login']?.asBoolean() ??
    defaultRemoteConfig.enable_vipps_login;
  const enable_vipps_payment_agreements =
    values['enable_vipps_payment_agreements']?.asBoolean() ??
    defaultRemoteConfig.enable_vipps_payment_agreements;
  const enable_virtual_stations =
    values['enable_virtual_stations']?.asBoolean() ??
    defaultRemoteConfig.enable_virtual_stations;
  const enable_in_app_review =
    values['enable_in_app_review']?.asBoolean() ??
    defaultRemoteConfig.enable_in_app_review;
  const enable_in_app_review_for_announcements =
    values['enable_in_app_review_for_announcements']?.asBoolean() ??
    defaultRemoteConfig.enable_in_app_review_for_announcements;
  const enable_smart_park_and_ride =
    values['enable_smart_park_and_ride']?.asBoolean() ??
    defaultRemoteConfig.enable_smart_park_and_ride;
  const enable_harbor_distances_api =
    values['enable_harbor_distances_api']?.asBoolean() ??
    defaultRemoteConfig.enable_harbor_distances_api;
  const booking_grace_period_seconds =
    values['booking_grace_period_seconds']?.asNumber() ??
    defaultRemoteConfig.booking_grace_period_seconds;
  const flex_booking_number_of_days_available =
    values['flex_booking_number_of_days_available']?.asNumber() ??
    defaultRemoteConfig.flex_booking_number_of_days_available;
  const flex_ticket_url =
    values['flex_ticket_url']?.asString() ??
    defaultRemoteConfig.flex_ticket_url;
  const live_vehicle_stale_threshold =
    values['live_vehicle_stale_threshold']?.asNumber() ??
    defaultRemoteConfig.live_vehicle_stale_threshold;
  const loading_screen_delay_ms =
    values['loading_screen_delay_ms']?.asNumber() ??
    defaultRemoteConfig.loading_screen_delay_ms;
  const map_max_pitch = Math.min(
    90,
    Math.max(
      0,
      values['map_max_pitch']?.asNumber() ?? defaultRemoteConfig.map_max_pitch,
    ),
  );
  const mapbox_api_token =
    values['mapbox_api_token']?.asString() ??
    defaultRemoteConfig.mapbox_api_token;
  const mapbox_nsr_source_layer_id =
    values['mapbox_nsr_source_layer_id']?.asString() ??
    defaultRemoteConfig.mapbox_nsr_source_layer_id;
  const mapbox_nsr_tileset_id =
    values['mapbox_nsr_tileset_id']?.asString() ??
    defaultRemoteConfig.mapbox_nsr_tileset_id;
  const mapbox_user_name =
    values['mapbox_user_name']?.asString() ??
    defaultRemoteConfig.mapbox_user_name;
  const minimum_app_version =
    values['minimum_app_version']?.asString() ??
    defaultRemoteConfig.minimum_app_version;
  const service_disruption_url =
    values['service_disruption_url']?.asString() ??
    defaultRemoteConfig.service_disruption_url;
  const token_timeout_in_seconds =
    values['token_timeout_in_seconds']?.asNumber() ??
    defaultRemoteConfig.token_timeout_in_seconds;
  const use_product_api_v2 =
    values['use_product_api_v2']?.asBoolean() ??
    defaultRemoteConfig.use_product_api_v2;
  const use_trygg_overgang_qr_code =
    values['use_trygg_overgang_qr_code']?.asBoolean() ??
    defaultRemoteConfig.use_trygg_overgang_qr_code;

  return {
    default_map_filter,
    disable_email_field_in_profile_page,
    disable_travelcard,
    enable_activate_ticket_now,
    enable_apple_pay,
    enable_auto_sale,
    enable_bonus,
    enable_car_sharing_in_map,
    enable_city_bikes_in_map,
    enable_event_stream,
    enable_event_stream_fare_contracts,
    enable_extended_onboarding,
    enable_experimental_features,
    enable_flexible_transport,
    enable_from_travel_search_to_ticket_boat,
    enable_from_travel_search_to_ticket,
    enable_geofencing_zones,
    enable_geofencing_zones_as_tiles,
    enable_google_pay,
    enable_intercom,
    enable_loading_screen,
    enable_map_3d,
    enable_map_pitch,
    enable_map_tile_preloading,
    enable_non_transit_trip_search,
    enable_new_token_barcode,
    enable_new_token_barcode_base64,
    enable_nynorsk,
    enable_on_behalf_of,
    enable_onboarding_login,
    enable_only_stop_places_checkbox,
    enable_parking_violations_reporting,
    enable_payment_agreement_onboarding_checkbox,
    enable_payment_agreement_onboarding_dots,
    enable_posthog,
    enable_posthog_session_replay,
    enable_push_notifications,
    enable_refunds,
    enable_save_trips,
    enable_save_trips_on_purchase,
    enable_server_time,
    enable_shmo_deep_integration_citybike,
    enable_shmo_pause_button,
    enable_show_cancelled_departures,
    enable_show_valid_time_info,
    enable_surface_view_map,
    enable_ticket_information,
    enable_ticket_transfer,
    enable_ticketing,
    enable_feide_connection,
    enable_tips_and_information,
    enable_token_fallback_on_timeout,
    enable_token_fallback,
    enable_travel_aid_stop_button,
    enable_travel_aid,
    enable_vehicles_in_map,
    enable_vipps_login,
    enable_vipps_payment_agreements,
    enable_virtual_stations,
    enable_in_app_review,
    enable_in_app_review_for_announcements,
    enable_smart_park_and_ride,
    enable_harbor_distances_api,
    booking_grace_period_seconds,
    flex_booking_number_of_days_available,
    flex_ticket_url,
    live_vehicle_stale_threshold,
    loading_screen_delay_ms,
    map_max_pitch,
    mapbox_api_token,
    mapbox_nsr_source_layer_id,
    mapbox_nsr_tileset_id,
    mapbox_user_name,
    minimum_app_version,
    service_disruption_url,
    token_timeout_in_seconds,
    use_product_api_v2,
    use_trygg_overgang_qr_code,
  };
}
