const express = require("express");
const router = express.Router();
const estateflowController = require("../controllers/estateflowController");
const { authenticateToken } = require("../middleware/auth");

/**
 * EstateFlow Routes
 * Property management, lead tracking, and portal integrations
 */

// ==================== PROPERTY24 INTEGRATION ====================

/**
 * @route   POST /api/estateflow/properties/search-property24
 * @desc    Search for properties on Property24
 * @body    { keyword?, propertyType?, minPrice?, maxPrice?, minBedrooms?, city?, page?, pageSize? }
 * @access  Private
 */
router.post(
  "/properties/search-property24",
  authenticateToken,
  estateflowController.searchProperty24,
);

/**
 * @route   POST /api/estateflow/sync/property24
 * @desc    Sync Property24 properties to local database
 * @body    { agentId, filters? }
 * @access  Private
 */
router.post(
  "/sync/property24",
  authenticateToken,
  estateflowController.syncProperty24Properties,
);

// ==================== PRIVATE PROPERTY INTEGRATION ====================

/**
 * @route   POST /api/estateflow/properties/search-private-property
 * @desc    Search for properties on Private Property
 * @body    { keyword?, propertyType?, minPrice?, maxPrice?, minBedrooms?, city?, page?, pageSize? }
 * @access  Private
 */
router.post(
  "/properties/search-private-property",
  authenticateToken,
  estateflowController.searchPrivateProperty,
);

/**
 * @route   POST /api/estateflow/properties/search-addprop
 * @desc    Search for properties on AddProp
 * @body    { keyword?, propertyType?, minPrice?, maxPrice?, minBedrooms?, city?, page?, pageSize? }
 * @access  Private
 */
router.post(
  "/properties/search-addprop",
  authenticateToken,
  estateflowController.searchAddProp,
);

/**
 * @route   POST /api/estateflow/sync/private-property
 * @desc    Sync Private Property listings to local database
 * @body    { agentId, filters? }
 * @access  Private
 */
router.post(
  "/sync/private-property",
  authenticateToken,
  estateflowController.syncPrivatePropertyListings,
);

/**
 * @route   POST /api/estateflow/sync/addprop
 * @desc    Sync AddProp listings to local database
 * @body    { agentId, filters? }
 * @access  Private
 */
router.post(
  "/sync/addprop",
  authenticateToken,
  estateflowController.syncAddPropListings,
);

// ==================== MULTI-PORTAL SYNC ====================

/**
 * @route   POST /api/estateflow/sync/all-portals
 * @desc    Sync both Property24 and Private Property for an agent
 * @body    { agentId, filters? }
 * @access  Private
 */
router.post(
  "/sync/all-portals",
  authenticateToken,
  estateflowController.syncAllPortals,
);

/**
 * @route   POST /api/estateflow/sync/property-leads
 * @desc    Sync leads from portals for specific property
 * @body    { propertyId, portal (PROPERTY24|PRIVATE_PROPERTY) }
 * @access  Private
 */
router.post(
  "/sync/property-leads",
  authenticateToken,
  estateflowController.syncPropertyLeads,
);

// ==================== PROPERTY MANAGEMENT ====================

/**
 * @route   GET /api/estateflow/areas/suggest
 * @desc    Suggest areas for area-first property journey
 * @query   { q?, limit? }
 * @access  Private
 */
router.get(
  "/areas/suggest",
  authenticateToken,
  estateflowController.suggestAreas,
);

/**
 * @route   GET /api/estateflow/properties
 * @desc    List all properties with filtering
 * @query   { agentId?, status?, source?, page?, pageSize? }
 * @access  Private
 */
router.get(
  "/properties",
  authenticateToken,
  estateflowController.listProperties,
);

/**
 * @route   GET /api/estateflow/properties/:propertyId
 * @desc    Get property details including leads and applications
 * @access  Private
 */
router.get(
  "/properties/:propertyId",
  authenticateToken,
  estateflowController.getProperty,
);

/**
 * @route   PATCH /api/estateflow/properties/:propertyId/status
 * @desc    Update property status and sync to portals
 * @body    { status }
 * @access  Private
 */
router.patch(
  "/properties/:propertyId/status",
  authenticateToken,
  estateflowController.updatePropertyStatus,
);

// ==================== LEAD MANAGEMENT ====================

/**
 * @route   GET /api/estateflow/leads
 * @desc    List leads with filtering
 * @query   { propertyId?, source?, status?, page?, pageSize? }
 * @access  Private
 */
router.get("/leads", authenticateToken, estateflowController.listLeads);

/**
 * @route   POST /api/estateflow/leads/:leadId/contact
 * @desc    Mark lead as contacted and add notes
 * @body    { notes? }
 * @access  Private
 */
router.post(
  "/leads/:leadId/contact",
  authenticateToken,
  estateflowController.contactLead,
);

// ==================== PORTAL INTEGRATION ENDPOINTS ====================

/**
 * @route   GET /api/estateflow/portals/property24/search
 * @desc    Search for properties on Property24
 * @query   { keyword?, minPrice?, maxPrice?, propertyType?, minBedrooms?, page?, pageSize? }
 * @access  Private
 */
router.get(
  "/portals/property24/search",
  authenticateToken,
  estateflowController.searchProperty24,
);

/**
 * @route   GET /api/estateflow/portals/privateproperty/search
 * @desc    Search for properties on Private Property
 * @query   { keyword?, minPrice?, maxPrice?, propertyType?, minBedrooms?, page?, pageSize? }
 * @access  Private
 */
router.get(
  "/portals/privateproperty/search",
  authenticateToken,
  estateflowController.searchPrivateProperty,
);

/**
 * @route   GET /api/estateflow/portals/addprop/search
 * @desc    Search for properties on AddProp
 * @query   { keyword?, minPrice?, maxPrice?, propertyType?, minBedrooms?, page?, pageSize? }
 * @access  Private
 */
router.get(
  "/portals/addprop/search",
  authenticateToken,
  estateflowController.searchAddProp,
);

/**
 * @route   POST /api/estateflow/portals/property24/sync
 * @desc    Sync Property24 properties to local database
 * @body    { agentId }
 * @access  Private
 */
router.post(
  "/portals/property24/sync",
  authenticateToken,
  estateflowController.syncProperty24Properties,
);

/**
 * @route   POST /api/estateflow/portals/privateproperty/sync
 * @desc    Sync Private Property listings to local database
 * @body    { agentId }
 * @access  Private
 */
router.post(
  "/portals/privateproperty/sync",
  authenticateToken,
  estateflowController.syncPrivatePropertyListings,
);

/**
 * @route   POST /api/estateflow/portals/addprop/sync
 * @desc    Sync AddProp properties to local database
 * @body    { agentId }
 * @access  Private
 */
router.post(
  "/portals/addprop/sync",
  authenticateToken,
  estateflowController.syncAddPropListings,
);

/**
 * @route   GET /api/estateflow/portals/synced
 * @desc    Get synced properties for agent
 * @query   { agentId, source? }
 * @access  Private
 */
router.get(
  "/portals/synced",
  authenticateToken,
  estateflowController.getSyncedProperties,
);

/**
 * @route   POST /api/estateflow/portals/unsync
 * @desc    Remove a synced property
 * @body    { propertyId, agentId }
 * @access  Private
 */
router.post(
  "/portals/unsync",
  authenticateToken,
  estateflowController.unsyncProperty,
);

/**
 * @route   POST /api/estateflow/portals/resync
 * @desc    Resync a property
 * @body    { propertyId, agentId }
 * @access  Private
 */
router.post(
  "/portals/resync",
  authenticateToken,
  estateflowController.resyncProperty,
);

/**
 * @route   GET /api/estateflow/portals/leads
 * @desc    Get portal leads for agent
 * @query   { agentId, status?, source? }
 * @access  Private
 */
router.get(
  "/portals/leads",
  authenticateToken,
  estateflowController.getPortalLeads,
);

/**
 * @route   POST /api/estateflow/portals/leads/update-status
 * @desc    Update lead status
 * @body    { leadId, status, agentId }
 * @access  Private
 */
router.post(
  "/portals/leads/update-status",
  authenticateToken,
  estateflowController.updateLeadStatus,
);

/**
 * @route   POST /api/estateflow/portals/leads/delete
 * @desc    Delete a lead contact
 * @body    { leadId, agentId }
 * @access  Private
 */
router.post(
  "/portals/leads/delete",
  authenticateToken,
  estateflowController.deleteLeadContact,
);

module.exports = router;
