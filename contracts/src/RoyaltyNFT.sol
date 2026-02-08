// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Minimal ERC165 interface.
interface IERC165 {
    /// @notice Checks if a contract implements an interface.
    function supportsInterface(bytes4 interfaceId) external view returns (bool);
}

/// @notice ERC-721 core interface.
interface IERC721 is IERC165 {
    /// @notice Emitted when `tokenId` moves from `from` to `to`.
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    /// @notice Emitted when `owner` approves `approved` to manage `tokenId`.
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    /// @notice Emitted when `owner` enables or disables `operator`.
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);

    /// @notice Returns the token owner.
    function ownerOf(uint256 tokenId) external view returns (address);
    /// @notice Returns the token balance for `owner`.
    function balanceOf(address owner) external view returns (uint256);
    /// @notice Approves `to` to manage `tokenId`.
    function approve(address to, uint256 tokenId) external;
    /// @notice Returns the approved address for `tokenId`.
    function getApproved(uint256 tokenId) external view returns (address);
    /// @notice Enables or disables `operator` to manage all caller tokens.
    function setApprovalForAll(address operator, bool approved) external;
    /// @notice Returns if `operator` can manage all tokens of `owner`.
    function isApprovedForAll(address owner, address operator) external view returns (bool);
    /// @notice Transfers `tokenId` from `from` to `to`.
    function transferFrom(address from, address to, uint256 tokenId) external;
    /// @notice Safely transfers `tokenId` from `from` to `to`.
    function safeTransferFrom(address from, address to, uint256 tokenId) external;
    /// @notice Safely transfers `tokenId` from `from` to `to` with data.
    function safeTransferFrom(address from, address to, uint256 tokenId, bytes calldata data) external;
}

/// @notice ERC-721 metadata interface.
interface IERC721Metadata is IERC721 {
    /// @notice Returns the collection name.
    function name() external view returns (string memory);
    /// @notice Returns the collection symbol.
    function symbol() external view returns (string memory);
    /// @notice Returns the token URI.
    function tokenURI(uint256 tokenId) external view returns (string memory);
}

/// @notice ERC-721 receiver interface.
interface IERC721Receiver {
    /// @notice Handles safe transfers to contracts.
    function onERC721Received(
        address operator,
        address from,
        uint256 tokenId,
        bytes calldata data
    ) external returns (bytes4);
}

/// @notice ERC-2981 royalty interface.
interface IERC2981 is IERC165 {
    /// @notice Returns royalty receiver and amount for a sale price.
    function royaltyInfo(uint256 tokenId, uint256 salePrice) external view returns (address, uint256);
}

/// @title RoyaltyNFT
/// @notice A minimal ERC-721 collection with ERC-2981 royalties.
contract RoyaltyNFT is IERC721Metadata, IERC2981 {
    /// @notice Emitted when ownership transfers.
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    string private _name;
    string private _symbol;
    string private _baseUri;

    uint256 public totalSupply;
    uint256 public immutable MAX_SUPPLY;

    /// @notice Address that can update collection settings.
    address public owner;

    mapping(uint256 => address) private _owners;
    mapping(address => uint256) private _balances;
    mapping(uint256 => address) private _tokenApprovals;
    mapping(address => mapping(address => bool)) private _operatorApprovals;

    struct RoyaltyInfo {
        address receiver;
        uint96 royaltyFraction;
    }

    uint96 private constant FEE_DENOMINATOR = 10_000;
    bytes10 private constant DECIMAL_SYMBOLS = "0123456789";
    RoyaltyInfo private _defaultRoyalty;
    mapping(uint256 => RoyaltyInfo) private _tokenRoyalty;

    /// @notice Restricts a function to the contract owner.
    modifier onlyOwner() {
        _onlyOwner();
        _;
    }

    /// @notice Creates the collection with initial settings.
    /// @param name_ Collection name.
    /// @param symbol_ Collection symbol.
    /// @param baseUri_ Base URI used for token metadata.
    /// @param maxSupply_ Maximum number of tokens.
    /// @param royaltyReceiver Receiver of default royalties.
    /// @param royaltyFeeNumerator Default royalty in basis points (out of 10,000).
    constructor(
        string memory name_,
        string memory symbol_,
        string memory baseUri_,
        uint256 maxSupply_,
        address royaltyReceiver,
        uint96 royaltyFeeNumerator
    ) {
        require(maxSupply_ > 0, "ERC721: max supply is zero");
        _name = name_;
        _symbol = symbol_;
        _baseUri = baseUri_;
        MAX_SUPPLY = maxSupply_;
        owner = msg.sender;

        if (royaltyReceiver != address(0)) {
            _setDefaultRoyalty(royaltyReceiver, royaltyFeeNumerator);
        }
    }

    /// @notice Transfers ownership to a new address.
    /// @param newOwner Address of the next owner.
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Owner: new owner is the zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    /// @notice Returns the collection name.
    function name() external view returns (string memory) {
        return _name;
    }

    /// @notice Returns the collection symbol.
    function symbol() external view returns (string memory) {
        return _symbol;
    }

    /// @notice Returns the base URI for metadata.
    function baseURI() external view returns (string memory) {
        return _baseUri;
    }

    /// @notice Returns the maximum supply of the collection.
    function maxSupply() external view returns (uint256) {
        return MAX_SUPPLY;
    }

    /// @notice Updates the base URI for metadata.
    /// @param newBaseURI New base URI string.
    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        _baseUri = newBaseURI;
    }

    /// @notice Returns the balance of `owner_`.
    /// @param owner_ Address to query.
    function balanceOf(address owner_) external view returns (uint256) {
        require(owner_ != address(0), "ERC721: balance query for the zero address");
        return _balances[owner_];
    }

    /// @notice Returns the owner of a token.
    /// @param tokenId Token identifier.
    function ownerOf(uint256 tokenId) external view returns (address) {
        address tokenOwner = _owners[tokenId];
        require(tokenOwner != address(0), "ERC721: owner query for nonexistent token");
        return tokenOwner;
    }

    /// @notice Returns the token metadata URI.
    /// @param tokenId Token identifier.
    function tokenURI(uint256 tokenId) external view returns (string memory) {
        require(_exists(tokenId), "ERC721Metadata: URI query for nonexistent token");
        if (bytes(_baseUri).length == 0) {
            return "";
        }
        return string(abi.encodePacked(_baseUri, _toString(tokenId)));
    }

    /// @notice Approves `to` to manage `tokenId`.
    /// @param to Approved address.
    /// @param tokenId Token identifier.
    function approve(address to, uint256 tokenId) external {
        address tokenOwner = _owners[tokenId];
        require(tokenOwner != address(0), "ERC721: approve for nonexistent token");
        require(to != tokenOwner, "ERC721: approval to current owner");
        require(
            msg.sender == tokenOwner || _operatorApprovals[tokenOwner][msg.sender],
            "ERC721: approve caller is not owner nor approved for all"
        );
        _approve(to, tokenId);
    }

    /// @notice Returns the approved address for `tokenId`.
    /// @param tokenId Token identifier.
    function getApproved(uint256 tokenId) external view returns (address) {
        require(_exists(tokenId), "ERC721: approved query for nonexistent token");
        return _tokenApprovals[tokenId];
    }

    /// @notice Sets or clears an operator for all caller tokens.
    /// @param operator Operator address.
    /// @param approved Whether operator is approved.
    function setApprovalForAll(address operator, bool approved) external {
        require(operator != msg.sender, "ERC721: approve to caller");
        _operatorApprovals[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    /// @notice Returns whether `operator` is approved for all tokens of `owner_`.
    /// @param owner_ Token owner address.
    /// @param operator Operator address.
    function isApprovedForAll(address owner_, address operator) external view returns (bool) {
        return _operatorApprovals[owner_][operator];
    }

    /// @notice Transfers `tokenId` from `from` to `to`.
    /// @param from Current owner.
    /// @param to New owner.
    /// @param tokenId Token identifier.
    function transferFrom(address from, address to, uint256 tokenId) public {
        require(_isApprovedOrOwner(msg.sender, tokenId), "ERC721: caller is not token owner or approved");
        _transfer(from, to, tokenId);
    }

    /// @notice Safely transfers `tokenId` from `from` to `to`.
    /// @param from Current owner.
    /// @param to New owner.
    /// @param tokenId Token identifier.
    function safeTransferFrom(address from, address to, uint256 tokenId) external {
        safeTransferFrom(from, to, tokenId, "");
    }

    /// @notice Safely transfers `tokenId` from `from` to `to` with data.
    /// @param from Current owner.
    /// @param to New owner.
    /// @param tokenId Token identifier.
    /// @param data Optional data for receiver.
    function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory data) public {
        transferFrom(from, to, tokenId);
        require(_checkOnErc721Received(from, to, tokenId, data), "ERC721: transfer to non ERC721Receiver implementer");
    }

    /// @notice Mints a new token to `to`.
    /// @param to Recipient address.
    /// @return tokenId Newly minted token id.
    function mint(address to) external returns (uint256 tokenId) {
        require(to != address(0), "ERC721: mint to the zero address");
        tokenId = totalSupply + 1;
        require(tokenId <= MAX_SUPPLY, "ERC721: max supply reached");
        totalSupply = tokenId;
        _mint(to, tokenId);
    }

    /// @notice Burns a token the caller owns or is approved for.
    /// @param tokenId Token identifier.
    function burn(uint256 tokenId) external {
        require(_isApprovedOrOwner(msg.sender, tokenId), "ERC721: caller is not token owner or approved");
        _burn(tokenId);
    }

    /// @notice Returns royalty receiver and amount for a sale price.
    /// @param tokenId Token identifier.
    /// @param salePrice Sale price in the same currency.
    function royaltyInfo(uint256 tokenId, uint256 salePrice) external view returns (address, uint256) {
        RoyaltyInfo memory royalty = _tokenRoyalty[tokenId];
        if (royalty.receiver == address(0)) {
            royalty = _defaultRoyalty;
        }
        if (royalty.receiver == address(0) || royalty.royaltyFraction == 0) {
            return (address(0), 0);
        }
        uint256 royaltyAmount = (salePrice * royalty.royaltyFraction) / FEE_DENOMINATOR;
        return (royalty.receiver, royaltyAmount);
    }

    /// @notice Sets the default royalty for all tokens.
    /// @param receiver Royalty receiver.
    /// @param feeNumerator Royalty in basis points (out of 10,000).
    function setDefaultRoyalty(address receiver, uint96 feeNumerator) external onlyOwner {
        _setDefaultRoyalty(receiver, feeNumerator);
    }

    /// @notice Removes the default royalty configuration.
    function deleteDefaultRoyalty() external onlyOwner {
        delete _defaultRoyalty;
    }

    /// @notice Sets royalty for a specific token.
    /// @param tokenId Token identifier.
    /// @param receiver Royalty receiver.
    /// @param feeNumerator Royalty in basis points (out of 10,000).
    function setTokenRoyalty(uint256 tokenId, address receiver, uint96 feeNumerator) external onlyOwner {
        _setTokenRoyalty(tokenId, receiver, feeNumerator);
    }

    /// @notice Clears the token-specific royalty and falls back to default.
    /// @param tokenId Token identifier.
    function resetTokenRoyalty(uint256 tokenId) external onlyOwner {
        delete _tokenRoyalty[tokenId];
    }

    /// @notice Returns true if an interface is supported.
    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return
            interfaceId == type(IERC165).interfaceId ||
            interfaceId == type(IERC721).interfaceId ||
            interfaceId == type(IERC721Metadata).interfaceId ||
            interfaceId == type(IERC2981).interfaceId;
    }

    /// @notice Returns whether `tokenId` exists.
    function _exists(uint256 tokenId) internal view returns (bool) {
        return _owners[tokenId] != address(0);
    }

    /// @notice Returns whether `spender` can manage `tokenId`.
    function _isApprovedOrOwner(address spender, uint256 tokenId) internal view returns (bool) {
        address tokenOwner = _owners[tokenId];
        return (spender == tokenOwner ||
            _tokenApprovals[tokenId] == spender ||
            _operatorApprovals[tokenOwner][spender]);
    }

    /// @notice Transfers a token.
    function _transfer(address from, address to, uint256 tokenId) internal {
        require(_owners[tokenId] == from, "ERC721: transfer from incorrect owner");
        require(to != address(0), "ERC721: transfer to the zero address");

        _approve(address(0), tokenId);

        unchecked {
            _balances[from] -= 1;
            _balances[to] += 1;
        }
        _owners[tokenId] = to;

        emit Transfer(from, to, tokenId);
    }

    /// @notice Mints a token.
    function _mint(address to, uint256 tokenId) internal {
        require(!_exists(tokenId), "ERC721: token already minted");
        _balances[to] += 1;
        _owners[tokenId] = to;
        emit Transfer(address(0), to, tokenId);
    }

    /// @notice Burns a token.
    function _burn(uint256 tokenId) internal {
        address tokenOwner = _owners[tokenId];
        require(tokenOwner != address(0), "ERC721: burn for nonexistent token");

        _approve(address(0), tokenId);

        unchecked {
            _balances[tokenOwner] -= 1;
        }
        delete _owners[tokenId];

        emit Transfer(tokenOwner, address(0), tokenId);
    }

    /// @notice Sets the approved address for a token.
    function _approve(address to, uint256 tokenId) internal {
        _tokenApprovals[tokenId] = to;
        emit Approval(_owners[tokenId], to, tokenId);
    }

    /// @notice Checks if a safe transfer is accepted.
    function _checkOnErc721Received(
        address from,
        address to,
        uint256 tokenId,
        bytes memory data
    ) internal returns (bool) {
        if (to.code.length == 0) {
            return true;
        }
        try IERC721Receiver(to).onERC721Received(msg.sender, from, tokenId, data) returns (bytes4 retval) {
            return retval == IERC721Receiver.onERC721Received.selector;
        } catch {
            return false;
        }
    }

    /// @notice Sets the default royalty info.
    function _setDefaultRoyalty(address receiver, uint96 feeNumerator) internal {
        require(receiver != address(0), "ERC2981: invalid receiver");
        require(feeNumerator <= FEE_DENOMINATOR, "ERC2981: royalty fee will exceed sale price");
        _defaultRoyalty = RoyaltyInfo({receiver: receiver, royaltyFraction: feeNumerator});
    }

    /// @notice Sets the royalty info for a specific token.
    function _setTokenRoyalty(uint256 tokenId, address receiver, uint96 feeNumerator) internal {
        require(receiver != address(0), "ERC2981: invalid receiver");
        require(feeNumerator <= FEE_DENOMINATOR, "ERC2981: royalty fee will exceed sale price");
        _tokenRoyalty[tokenId] = RoyaltyInfo({receiver: receiver, royaltyFraction: feeNumerator});
    }

    /// @notice Converts a number to a string.
    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) {
            return "0";
        }
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = DECIMAL_SYMBOLS[value % 10];
            value /= 10;
        }
        return string(buffer);
    }

    /// @notice Reverts when the caller is not the owner.
    function _onlyOwner() internal view {
        require(msg.sender == owner, "Owner: caller is not the owner");
    }
}
