// SPDX-License-Identifier: UNLICENSED
pragma solidity >=0.8.24 <0.10.0;

/// @title ExamRegistry
/// @notice Anchors the hash of each sealed exam paper with a time-lock that can
///         never be moved earlier, records every access after release, and
///         anchors the head of the off-chain audit log.
/// @dev    The ciphertext and key shards stay off chain. The contract is the
///         source of truth for "may this paper be opened yet?".
contract ExamRegistry {
    struct Paper {
        bytes32 contentHash; // sha256(iv || tag || ciphertext)
        uint64 unlockAt; // unix seconds, fixed at registration
        uint64 registeredAt;
        bool revoked;
        uint32 accessCount;
    }

    address public immutable owner;
    mapping(address => bool) public registrars;
    mapping(bytes32 => Paper) private _papers;

    bytes32 public auditHead;
    uint256 public auditSeq;

    event RegistrarSet(address indexed account, bool enabled);
    event PaperRegistered(bytes32 indexed paperId, bytes32 contentHash, uint64 unlockAt);
    event PaperRevocation(bytes32 indexed paperId);
    event AccessRecorded(bytes32 indexed paperId, bytes32 indexed actor, uint32 count);
    event AuditAnchored(bytes32 headHash, uint256 toSeq);

    error NotOwner();
    error NotRegistrar();
    error AlreadyRegistered();
    error UnknownPaper();
    error InvalidUnlock(uint64 unlockAt, uint64 nowTs);
    error PaperLocked(uint64 unlockAt, uint64 nowTs);
    error PaperRevoked();
    error StaleAnchor(uint256 lastSeq);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyRegistrar() {
        if (!registrars[msg.sender]) revert NotRegistrar();
        _;
    }

    constructor() {
        owner = msg.sender;
        registrars[msg.sender] = true;
        emit RegistrarSet(msg.sender, true);
    }

    function setRegistrar(address account, bool enabled) external onlyOwner {
        registrars[account] = enabled;
        emit RegistrarSet(account, enabled);
    }

    /// @notice Register a sealed paper. There is deliberately no function to
    ///         change unlockAt afterwards.
    function registerPaper(bytes32 paperId, bytes32 contentHash, uint64 unlockAt) external onlyRegistrar {
        if (_papers[paperId].registeredAt != 0) revert AlreadyRegistered();
        uint64 nowTs = uint64(block.timestamp);
        if (unlockAt <= nowTs) revert InvalidUnlock(unlockAt, nowTs);
        _papers[paperId] = Paper(contentHash, unlockAt, nowTs, false, 0);
        emit PaperRegistered(paperId, contentHash, unlockAt);
    }

    /// @notice Permanently close a paper, e.g. after a suspected compromise.
    function revokePaper(bytes32 paperId) external onlyRegistrar {
        Paper storage p = _paper(paperId);
        if (p.revoked) revert PaperRevoked();
        p.revoked = true;
        emit PaperRevocation(paperId);
    }

    /// @notice Record that `actor` opened the paper. Reverts before unlockAt,
    ///         which is what the API checks before releasing key shards.
    function recordAccess(bytes32 paperId, bytes32 actor) external onlyRegistrar {
        Paper storage p = _paper(paperId);
        if (p.revoked) revert PaperRevoked();
        if (block.timestamp < p.unlockAt) revert PaperLocked(p.unlockAt, uint64(block.timestamp));
        unchecked {
            p.accessCount += 1;
        }
        emit AccessRecorded(paperId, actor, p.accessCount);
    }

    /// @notice Anchor the head hash of the hash-chained audit log.
    function anchorAudit(bytes32 headHash, uint256 toSeq) external onlyRegistrar {
        if (toSeq <= auditSeq) revert StaleAnchor(auditSeq);
        auditHead = headHash;
        auditSeq = toSeq;
        emit AuditAnchored(headHash, toSeq);
    }

    function getPaper(bytes32 paperId)
        external
        view
        returns (bytes32 contentHash, uint64 unlockAt, uint64 registeredAt, bool revoked, uint32 accessCount)
    {
        Paper storage p = _paper(paperId);
        return (p.contentHash, p.unlockAt, p.registeredAt, p.revoked, p.accessCount);
    }

    function isUnlocked(bytes32 paperId) external view returns (bool) {
        Paper storage p = _papers[paperId];
        return p.registeredAt != 0 && !p.revoked && block.timestamp >= p.unlockAt;
    }

    function _paper(bytes32 paperId) private view returns (Paper storage p) {
        p = _papers[paperId];
        if (p.registeredAt == 0) revert UnknownPaper();
    }
}
