<?php
declare(strict_types=1);
/** 2026-12-13 / 1.3.3: Pouze čtecí kontrola po nativní migraci. Legenda: o objekt, s řetězec, a pole. */
require '/var/www/html/lib/base.php';
$oDb = \OC::$server->get(\OCP\IDBConnection::class);
$sPrefix = (string)\OC::$server->get(\OCP\IConfig::class)->getSystemValue('dbtableprefix', 'oc_');
if (!preg_match('/^[A-Za-z0-9_]+$/D', $sPrefix)) throw new \RuntimeException('Invalid table prefix');
$oSchema = $oDb->createSchema();
$aRequired = [
    'hc_homewiki_pages' => [['id', 'owner_uid', 'parent_id', 'title', 'slug', 'file_path', 'visibility', 'pinned', 'sort_order', 'created_at', 'updated_at', 'revision', 'all_can_edit', 'all_can_delete', 'all_can_share', 'inherit_sharing'], ['hc_hw_pages_owner', 'hc_hw_pages_parent', 'hc_hw_pages_pinned', 'hc_hw_pages_owner_slug']],
    'hc_homewiki_acl' => [['id', 'page_id', 'subject_type', 'subject_id', 'can_read', 'can_edit', 'can_delete', 'can_share'], ['hc_hw_acl_page', 'hc_hw_acl_unique']],
    'hc_homewiki_aliases' => [['id', 'page_id', 'owner_uid', 'alias'], ['hc_hw_alias_page', 'hc_hw_alias_owner_alias']],
    'hc_homewiki_links' => [['id', 'source_page_id', 'target_page_id', 'target_raw', 'link_type'], ['hc_hw_links_source', 'hc_hw_links_target']],
    'hc_homewiki_trash' => [['id', 'owner_uid', 'title', 'trash_path', 'page_json', 'acl_json', 'aliases_json', 'deleted_at', 'deleted_by'], ['hc_hw_trash_owner_time']],
    'hc_homewiki_tags' => [['id', 'owner_uid', 'name', 'normalized_name', 'created_at', 'updated_at'], ['hc_hw_tags_owner', 'hc_hw_tags_owner_name']],
    'hc_homewiki_page_tags' => [['id', 'page_id', 'tag_id', 'created_at'], ['hc_hw_page_tags_page', 'hc_hw_page_tags_tag', 'hc_hw_page_tags_unique']],
 ];
foreach ($aRequired as $sLogical => $aParts) {
    $sPhysical = $sPrefix . $sLogical;
    if (!$oSchema->hasTable($sPhysical)) throw new \RuntimeException('Missing table: ' . $sPhysical);
    $oTable = $oSchema->getTable($sPhysical);
    foreach ($aParts[0] as $sColumn) if (!$oTable->hasColumn($sColumn)) throw new \RuntimeException('Missing column: ' . $sPhysical . '.' . $sColumn);
    foreach ($aParts[1] as $sIndex) if (!$oTable->hasIndex($sIndex)) throw new \RuntimeException('Missing index: ' . $sPhysical . '.' . $sIndex);
    if (!$oTable->hasPrimaryKey()) throw new \RuntimeException('Missing primary key: ' . $sPhysical);
}
echo "Database schema: OK (" . count($aRequired) . " tables)\n";
